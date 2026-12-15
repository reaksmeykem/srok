# Runs a command with FIREWORKS_API_KEY set from the local Nexus CLI keychain entry.
# The key is never printed or written to disk.
# Usage: powershell -File scripts\with-nexus-key.ps1 "<command line>"
param(
  [Parameter(Mandatory = $true, Position = 0)]
  [string]$Command
)

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class CredRead {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public struct CREDENTIAL {
    public int Flags; public int Type; public string TargetName; public string Comment;
    public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
    public int CredentialBlobSize; public IntPtr CredentialBlob;
    public int Persist; public int AttributeCount; public IntPtr Attributes;
    public string TargetAlias; public string UserName;
  }
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  public static extern bool CredReadW(string target, int type, int flags, out IntPtr credPtr);
  [DllImport("advapi32.dll")]
  public static extern void CredFree(IntPtr cred);
}
"@

$ptr = [IntPtr]::Zero
if (-not [CredRead]::CredReadW("fireworks-api-key.FireworksAI", 1, 0, [ref]$ptr)) {
  Write-Error "Credential 'fireworks-api-key.FireworksAI' not found. Run 'nexus login' or set FIREWORKS_API_KEY manually."
  exit 1
}
$cred = [Runtime.InteropServices.Marshal]::PtrToStructure($ptr, [type][CredRead+CREDENTIAL])
$bytes = New-Object byte[] $cred.CredentialBlobSize
[Runtime.InteropServices.Marshal]::Copy($cred.CredentialBlob, $bytes, 0, $cred.CredentialBlobSize)
[CredRead]::CredFree($ptr)

# keytar stores the secret as UTF-16LE on Windows
$key = [Text.Encoding]::Unicode.GetString($bytes).TrimEnd([char]0)
$env:FIREWORKS_API_KEY = $key
Invoke-Expression $Command
exit $LASTEXITCODE
