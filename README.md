# LogHunter

Investigate SSH logins in your browser. Follow a source IP to an account, replay login attempts in file order, and check the original log line before recording a finding.

**[Open LogHunter](https://mayleneee01.github.io/LogHunter/)** · [Download the standalone HTML](https://raw.githubusercontent.com/mayleneee01/LogHunter/main/index.html) · [Quick start](#quick-start) · [How priority works](#how-priority-works) · [MIT license](LICENSE)

![LogHunter showing a successful SSH login after three failures for the same account, host and IP](docs/ssh-map.png)

*The screenshot uses synthetic records. The app opens with an empty workspace.*

## Quick start

**Open the file directly.** Save the standalone HTML as `index.html` and open it in a modern browser. If your browser displays the HTML source, use **Save page as**. The app works offline without an account or a backend.

**Or run a local server.** With Git and Python 3 installed, run these commands in a terminal.

```bash
git clone https://github.com/mayleneee01/LogHunter.git
cd LogHunter
python3 -m http.server 8174 --bind 127.0.0.1
```

Open [localhost on port 8174](http://127.0.0.1:8174/). Stop the server with Ctrl+C.

## Review a login sequence

1. Click **Choose file** and select a UTF-8 `.log`, `.txt`, `.csv` or `.json` file up to 5 MiB.
2. For recognized SSH messages, use **Map** to follow an IP, account and login result. Switch to **Log** to compare attempts. Playback follows file order, even if timestamps are out of order.
3. Select an event and expand **Original evidence** to check the source line. Bookmark it, write a note or mark it as reviewed.
4. Choose **Export report** to download JSON or print to PDF. The report includes all recognized events and notes, even when a filter is active.

### What the parser recognizes

The SSH parser looks for common Linux `sshd` and `sshd-session` messages with an `Accepted` or `Failed` outcome. It reads IPv4 and IPv6 addresses. The dashboard can search other text, including formatted JSON, and displays the first 500 matching lines. CSV and JSON fields are not automatically converted into SSH events.

### How priority works

LogHunter counts earlier failures separately for each **source IP, host and account**. A successful login resets that group's counter. There is no time window.

| Earlier failures in the group | Failed login | Successful login |
| --- | --- | --- |
| 0 | Medium | Low |
| 1 | Medium | Medium |
| 2 | High | Medium |
| 3 or more | High | High |

In the screenshot, three failures precede a successful login within 23 seconds. The fourth event is high priority. The log confirms that authentication succeeded. To determine who signed in, check the time and device with the account owner.

## Privacy and exports

LogHunter reads files in the browser. Closing a file, replacing it or refreshing the tab clears the current review. Only the theme preference persists. **Export before closing** and treat reports as sensitive because they include original log lines.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `/` | Search the open file |
| `Space` | Play or pause |
| `←` / `→` | Previous or next event |
| `B` / `N` | Toggle bookmark or open notes |
| `Esc` | Close a dialog |

## Build and test

The app uses JavaScript, HTML, CSS and SVG. Edit the files in `src/`, then use Node.js 22 to rebuild the standalone page and test the parser. No npm install is needed.

```bash
node build.mjs
node --test tests/*.mjs
```

Commit the regenerated `index.html` with source changes. The parser lives in [src/import.js](src/import.js), the map in [src/filemap.js](src/filemap.js), and the review controls in [src/app.js](src/app.js).

## Static hosting

Serve only the built `index.html` on a static host. This repository also has a dedicated [gh-pages branch](https://github.com/mayleneee01/LogHunter/tree/gh-pages) containing the standalone page and `.nojekyll`. In **Settings → Pages**, select **Deploy from a branch**, choose **gh-pages** and **/ (root)**, then save. After changing the app, copy the rebuilt HTML to that branch and push it to publish the update.

## License

LogHunter is available under the [MIT License](LICENSE). Lucide icons retain their [license and attribution](LUCIDE-LICENSE.txt).
