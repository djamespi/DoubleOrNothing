# DoubleOrNothing

A gambling survival game where you, are drowning in debt and your only way out is to gamble. Play casino-style minigames, betting your limited money on risky games for a change to pay off your debt. (2D game)

## Development setup

The game runs in a .NET 10 ASP.NET Core Blazor Web App. Blazor WebAssembly runs the C# game rules in the browser. Tailwind CSS v4 styles the host page, and the Canvas and Web Audio modules render the game.

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js 24 LTS with npm](https://nodejs.org/download)

### Run locally

From the repository root, install the dependencies and start the app.

```sh
npm ci
dotnet watch --project DoubleOrNothing/Web --launch-profile http
```

Open [http://localhost:5131](http://localhost:5131). For local HTTPS, run `dotnet dev-certs https --trust` and use the `https` launch profile at port 7172.

The .NET build compiles Tailwind automatically. Run `npm run watch:css` in a second terminal while editing Tailwind classes. The source stylesheet is `DoubleOrNothing/Client/Styles/tailwind.input.css`.

### Project structure

| Path | Responsibility |
| --- | --- |
| `DoubleOrNothing/Web/` | ASP.NET Core hosting, routes, and site layout |
| `DoubleOrNothing/Client/` | Blazor WebAssembly game view, JavaScript interop, styles, and browser assets |
| `DoubleOrNothing/Game/` | C# game rules, run state, economy, and progression |
| `supabase/` | Checkpoint database migration and Edge Function |

The web host loads the browser client, which calls the game rules library. The client keeps its canvas engine, shared artwork, and scenes under `wwwroot/game/`. Individual minigames live in `presentation/scenes/tables/` within that directory.

See [DESIGN.md](DESIGN.md) for the design and rules recovered from the Figma Make game.

### Checkpoint storage

The game saves the beginning of each night. The title screen offers Continue when a checkpoint exists. A browser-local copy keeps Continue available offline, and an Edge Function syncs checkpoints to the DoubleOrNothing Supabase project. The browser profile and site address identify the save, so checkpoints are scoped to that browser and address.

To point another deployment at a different Supabase project, apply the migration in `supabase/migrations/`, deploy the `checkpoint` Edge Function using `supabase/config.toml`, and set the project endpoint and publishable key in `DoubleOrNothing/Client/wwwroot/game/persistence/checkpoints.js`. The function uses Supabase's server-only service credentials. Never put those credentials in the browser module.

### Build and publish

```sh
dotnet build
dotnet publish DoubleOrNothing/Web/Web.csproj -c Release
```

Both commands compile Tailwind after `npm ci`. The published app includes the generated CSS and runs without Node.js.
