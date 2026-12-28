# Contributing to InoQR Frontend

Thank you for your interest in contributing to InoQR! We welcome contributions that improve the project, documentation, and user experience.

## Getting Started

### 1. Fork the Repository

Fork the official repository to your GitHub account:

https://github.com/inovus-labs/inoqr-frontend

### 2. Clone Your Fork

Clone your fork to your local machine:

```bash
git clone https://github.com/YOUR-USERNAME/inoqr-frontend.git
```

Navigate into the project directory:

```bash
cd inoqr-frontend
```

### 3. Install Dependencies

Install the required packages:

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

Add the required API configuration:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Refer to `.env.example` for the project's environment configuration requirements.

### 5. Start the Development Server

Run:

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## Development Guidelines

Before making changes:

1. Check the existing documentation and project structure.
2. Understand the relevant files before editing.
3. Keep changes focused on one task.
4. Follow the existing coding and documentation style.
5. Avoid committing environment files, secrets, or generated dependencies.

## Branching Guidelines

Create a separate branch for each contribution.

Example:

```bash
git switch -c docs/update-guide
```

Use descriptive branch names, such as:

- `docs/update-guide`
- `docs/fix-routes`
- `fix/navigation-issue`
- `feature/new-functionality`

## Checking Your Changes

Before submitting your contribution, run:

```bash
npm run build
```

Run the lint command:

```bash
npm run lint
```

Review your changes:

```bash
git diff
```

For staged changes, use:

```bash
git diff --cached --check
```

Fix any relevant issues before submitting.

## Commit Guidelines

Use clear and descriptive commit messages.

Examples:

```bash
git add .
git commit -m "docs: improve frontend documentation"
```

Suggested prefixes:

- `docs:` Documentation changes
- `fix:` Bug fixes
- `feat:` New functionality
- `refactor:` Code improvements
- `style:` Formatting changes

## Submitting a Pull Request

Push your branch to your fork:

```bash
git push -u origin your-branch-name
```

Then create a Pull Request against the official repository:

- Base repository: `inovus-labs/inoqr-frontend`
- Base branch: `main`
- Compare branch: your fork's contribution branch

Include the following in your Pull Request:

1. A clear title.
2. A short description of the changes.
3. The reason for the contribution.
4. Any relevant testing information.

Wait for maintainer review and address requested changes if necessary.

## Documentation Guidelines

When updating documentation:

- Use clear and simple language.
- Use Markdown headings and code blocks.
- Verify technical details against the current source code.
- Keep examples accurate and up to date.
- Avoid documenting unimplemented features as available functionality.

## Questions and Support

For questions or contribution-related discussions, use the official InoQR GitHub repository:

https://github.com/inovus-labs/inoqr-frontend

Thank you for helping improve InoQR!

**Happy Contributing!**
