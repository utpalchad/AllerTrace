# AllerTrace Dashboard

The Jira Custom UI frontend for AllerTrace, an
evidence-driven supplier allergen impact intelligence
platform.

## Technology Stack

- React
- Vite
- Atlassian Forge Bridge
- React Flow
- Recharts
- Framer Motion
- Lucide React

## Dashboard Modules

1. Command Centre
2. Impact Analysis
3. Specification History
4. Scenario Simulation
5. QA Workflow
6. Audit Intelligence
7. Access Control

## Development

Install dependencies:

    npm ci

Start the Vite development server:

    npm run dev

Create the production build:

    npm run build

Full application functionality requires an installed
Atlassian Forge environment with the appropriate
backend services and seeded manufacturing dataset.

The standalone Vite server does not reproduce
the complete Jira and Forge runtime.

## Documentation

- [Project README](../../README.md)
- [System Architecture](../../docs/ARCHITECTURE.md)
- [Security](../../docs/SECURITY.md)
- [MCP Integration](../../docs/MCP.md)
- [Testing](../../docs/TESTING.md)

## Security

The frontend is not an authorization boundary.
Protected operations are independently authorized
by the Forge backend.

AllerTrace does not grant food safety approval
or authorize product release.

