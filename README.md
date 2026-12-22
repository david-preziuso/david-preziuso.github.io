## David Preziuso — Personal Website

Personal site for **David Preziuso**, full-stack developer at IBM Federal Consulting.

**Live:** https://david-preziuso.github.io/

Built with plain HTML, CSS, and a bit of JavaScript—no framework required.

### Structure

- **`index.html`** – Main single-page layout (hero, about, side projects, experience, contact/links).
- **`styles.css`** – Visual design, responsive layout, and modern UI styling.
- **`script.js`** – Light interaction: theme toggle, mobile nav, smooth scrolling, and dynamic year.
- **`package.json`** – Minimal dev dependency to run a local static server.

### Running locally

1. Install dependencies (only `serve` for local hosting):
   ```bash
   npm install
   ```
2. Start a local server:
   ```bash
   npm start
   ```
3. Open the printed URL in your browser (usually `http://localhost:3000` or `http://localhost:5000`).

You can also just open `index.html` directly in a browser without running any commands, but using `npm start` gives a slightly nicer dev experience.

### Maintaining the site

Each project card supplies its title and links to the keyboard menu. Use Ctrl+K or ⌘K and search for the project name to verify both destinations. Update the corresponding case study and `llms.txt` when the implementation changes.

- [ProductPilot](https://david-preziuso.github.io/case-studies/productpilot/) follows one request from evidence to an issue.
- [FounderCRM](https://david-preziuso.github.io/case-studies/foundercrm/) shows a sales conversation and its proposed actions.
- [Quant Research Agent](https://david-preziuso.github.io/case-studies/quant-agent/) includes the research decisions and rejected hypotheses.
- [Chess Playbook](https://david-preziuso.github.io/chess-playbook/) is deployed separately from its own repository.
