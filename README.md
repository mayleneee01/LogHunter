# LogHunter

LogHunter is a browser-based log viewer for reviewing SSH authentication activity. Open a file, follow a source IP across accounts, check the original log lines and export your findings.

## Getting started

Open `index.html` in a modern browser or serve that file on a static HTTPS host. The app starts empty and requires no server, API key or account.

1. Choose a UTF-8 LOG, TXT, CSV or JSON file up to 5 MiB.
2. Review recognized SSH events in the map or list. Use the dashboard to search file contents and filter playback by source IP. The text preview displays the first 500 matching lines.
3. Select an event to inspect its source line, bookmark it, add notes or mark it as reviewed.
4. Export JSON or use the print dialog to save a PDF before closing the file.

## What the map means

The parser recognizes common Linux sshd Accepted and Failed messages. Other records remain searchable as text. Events follow file order. The map groups attempts by source IP, host and account. A high priority label can result from repeated failures or a success following at least three failures in the same group. These labels help prioritize review. They do not establish account compromise.

## Privacy

Files and review notes stay in the current tab. Closing the file or reloading clears them. The theme preference is saved locally. Exported reports contain original log lines and may include sensitive data.

## Development

Edit the files in `src/` and run `node build.mjs` to regenerate the standalone HTML. No npm installation is required. Run `node --test tests/*.mjs` to check parsing and grouping.

## License

LogHunter's original code is licensed under the [MIT License](LICENSE). Lucide icons retain their [original license and attribution](LUCIDE-LICENSE.txt).
