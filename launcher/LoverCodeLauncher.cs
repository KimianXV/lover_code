using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace LoverCodeLauncher
{
    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string projectDir = ResolveProjectDirectory(baseDir);

            if (string.IsNullOrEmpty(projectDir))
            {
                MessageBox.Show(
                    "Não foi possível localizar o arquivo package.json do projeto Lover Code.",
                    "Lover Code",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            bool hasDist = File.Exists(Path.Combine(projectDir, "dist", "index.html"));
            int port = hasDist ? 4173 : 5173;
            string url = "http://127.0.0.1:" + port;
            string logPath = Path.Combine(Path.GetTempPath(), "LoverCodeLauncher.log");

            Process serverProcess = null;
            bool startedServerHere = false;

            try
            {
                if (!IsAnyLocalPortOpen(port))
                {
                    string viteScript = Path.Combine(projectDir, "node_modules", "vite", "bin", "vite.js");
                    if (!File.Exists(viteScript))
                    {
                        MessageBox.Show(
                            "O Vite não foi encontrado em 'node_modules'.\nExecute 'npm install' na pasta do projeto antes de iniciar.",
                            "Lover Code",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Warning
                        );
                        return;
                    }

                    string nodeExe = FindNodeExecutable();
                    if (nodeExe == null)
                    {
                        MessageBox.Show(
                            "Node.js não foi encontrado no sistema.\nInstale o Node.js em https://nodejs.org para executar o projeto.",
                            "Lover Code",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return;
                    }

                    string viteArgs = hasDist
                        ? string.Format("\"{0}\" preview --host 127.0.0.1 --port 4173 --strictPort", viteScript)
                        : string.Format("\"{0}\" --host 127.0.0.1 --port 5173 --strictPort", viteScript);

                    var startInfo = new ProcessStartInfo
                    {
                        FileName = nodeExe,
                        Arguments = viteArgs,
                        WorkingDirectory = projectDir,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        WindowStyle = ProcessWindowStyle.Hidden,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true
                    };

                    serverProcess = new Process { StartInfo = startInfo };
                    using (var logWriter = new StreamWriter(logPath, false))
                    {
                        logWriter.AutoFlush = true;
                        object logLock = new object();

                        serverProcess.OutputDataReceived += (s, e) =>
                        {
                            if (e.Data == null) return;
                            lock (logLock) { logWriter.WriteLine(e.Data); }
                        };
                        serverProcess.ErrorDataReceived += (s, e) =>
                        {
                            if (e.Data == null) return;
                            lock (logLock) { logWriter.WriteLine("[ERR] " + e.Data); }
                        };

                        serverProcess.Start();
                        serverProcess.BeginOutputReadLine();
                        serverProcess.BeginErrorReadLine();
                        startedServerHere = true;

                        bool ready = WaitForPort(serverProcess, port, 40000);
                        if (!ready)
                        {
                            string details = ReadTailSafe(logPath);
                            MessageBox.Show(
                                "O servidor local não respondeu em " + url + "." +
                                (string.IsNullOrEmpty(details) ? "" : "\n\nDetalhes:\n" + details),
                                "Lover Code",
                                MessageBoxButtons.OK,
                                MessageBoxIcon.Error
                            );
                            return;
                        }
                    }
                }
                else if (IsPortOpen(AddressFamily.InterNetworkV6, "::1", port) &&
                         !IsPortOpen(AddressFamily.InterNetwork, "127.0.0.1", port))
                {
                    url = "http://localhost:" + port;
                }

                LaunchGameWindow(url, startedServerHere ? serverProcess : null);
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Erro ao iniciar o Lover Code:\n" + ex.Message,
                    "Lover Code",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
            finally
            {
                if (startedServerHere && serverProcess != null && !serverProcess.HasExited)
                {
                    KillProcessTree(serverProcess.Id);
                }
            }
        }

        private static string ResolveProjectDirectory(string startDir)
        {
            string current = Path.GetFullPath(startDir.TrimEnd(Path.DirectorySeparatorChar));
            for (int i = 0; i < 4; i++)
            {
                if (File.Exists(Path.Combine(current, "package.json")))
                {
                    return current;
                }
                DirectoryInfo parent = Directory.GetParent(current);
                if (parent == null) break;
                current = parent.FullName;
            }
            return null;
        }

        private static string FindNodeExecutable()
        {
            string[] fixedCandidates =
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "nodejs", "node.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "nodejs", "node.exe")
            };

            foreach (string path in fixedCandidates)
            {
                if (File.Exists(path)) return path;
            }

            string pathEnv = Environment.GetEnvironmentVariable("PATH") ?? "";
            foreach (string dir in pathEnv.Split(';'))
            {
                if (string.IsNullOrWhiteSpace(dir)) continue;
                try
                {
                    string candidate = Path.Combine(dir.Trim(), "node.exe");
                    if (File.Exists(candidate)) return candidate;
                }
                catch
                {
                    // Ignora entradas inválidas no PATH
                }
            }

            return null;
        }

        private static bool IsAnyLocalPortOpen(int port)
        {
            return IsPortOpen(AddressFamily.InterNetwork, "127.0.0.1", port) ||
                   IsPortOpen(AddressFamily.InterNetworkV6, "::1", port);
        }

        private static bool IsPortOpen(AddressFamily family, string ipString, int port)
        {
            try
            {
                IPAddress ip = IPAddress.Parse(ipString);
                using (var client = new TcpClient(family))
                {
                    IAsyncResult result = client.BeginConnect(ip, port, null, null);
                    bool success = result.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(250));
                    if (!success) return false;
                    client.EndConnect(result);
                    return true;
                }
            }
            catch
            {
                return false;
            }
        }

        private static bool WaitForPort(Process serverProcess, int port, int timeoutMs)
        {
            var sw = Stopwatch.StartNew();
            while (sw.ElapsedMilliseconds < timeoutMs)
            {
                if (serverProcess.HasExited)
                {
                    return false;
                }
                if (IsAnyLocalPortOpen(port))
                {
                    return true;
                }
                Thread.Sleep(250);
            }
            return false;
        }

        private static string ReadTailSafe(string path)
        {
            try
            {
                if (!File.Exists(path)) return "";
                string text = File.ReadAllText(path).Trim();
                if (text.Length > 500)
                {
                    return text.Substring(text.Length - 500);
                }
                return text;
            }
            catch
            {
                return "";
            }
        }

        private static string FindAppBrowserExecutable()
        {
            string[] candidates =
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Google", "Chrome", "Application", "chrome.exe")
            };

            foreach (string path in candidates)
            {
                if (File.Exists(path)) return path;
            }
            return null;
        }

        private static void LaunchGameWindow(string url, Process serverToKeepAlive)
        {
            string browserExe = FindAppBrowserExecutable();
            if (browserExe != null)
            {
                string profileDir = Path.Combine(Path.GetTempPath(), "LoverCodeAppProfile");
                Directory.CreateDirectory(profileDir);

                var appInfo = new ProcessStartInfo
                {
                    FileName = browserExe,
                    Arguments = string.Format(
                        "--app=\"{0}\" --user-data-dir=\"{1}\" --window-size=1280,752",
                        url,
                        profileDir
                    ),
                    UseShellExecute = false
                };

                using (Process browser = Process.Start(appInfo))
                {
                    if (browser != null && serverToKeepAlive != null)
                    {
                        browser.WaitForExit();
                    }
                }
                return;
            }

            Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true });
            if (serverToKeepAlive != null)
            {
                MessageBox.Show(
                    "Lover Code está rodando em " + url + ".\nClique em OK quando terminar de jogar para encerrar o servidor local.",
                    "Lover Code em execução",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
            }
        }

        private static void KillProcessTree(int pid)
        {
            try
            {
                var killer = new ProcessStartInfo
                {
                    FileName = "taskkill",
                    Arguments = "/PID " + pid + " /T /F",
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WindowStyle = ProcessWindowStyle.Hidden
                };
                using (Process p = Process.Start(killer))
                {
                    if (p != null) p.WaitForExit(3000);
                }
            }
            catch
            {
                // Ignora caso já tenha sido encerrado
            }
        }
    }
}
