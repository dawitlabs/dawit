# Infrastructure cost and resource budget

Two kinds of cost matter here: what the architecture consumes on the development machine, and what it
would consume if hosted. Only the first has been measured. The second is deliberately left unpriced
rather than estimated from memory.

## Development machine, measured

| Property | Value                                                      |
| -------- | ---------------------------------------------------------- |
| CPU      | Intel i5-6300U, 2 physical cores, 4 threads, 3.0 GHz max   |
| RAM      | 15 GiB total, ~10 GiB available at the time of measurement |
| Swap     | 30 GiB (15.5 GiB swapfile + 15.5 GiB zram)                 |
| Disk     | 237 GB total, 69 GB free (71% used)                        |
| Network  | approximately 705 KB/s sustained                           |

This hardware is the binding constraint on the architecture, not the software.

### What Round 01 actually consumes

| Item                                  | Measured                                                       |
| ------------------------------------- | -------------------------------------------------------------- |
| `node_modules` (whole workspace)      | 411 MB across 392 packages                                     |
| Largest single package                | `typescript@6.0.3` at 24 MB                                    |
| Rolldown native bindings              | 44 MB (22 MB gnu + 22 MB musl)                                 |
| Oxlint native bindings                | 32 MB (both libc variants)                                     |
| sharp + libvips bindings              | 37 MB                                                          |
| Production build, peak RSS            | 455.3 MiB +/- 3.3 MiB                                          |
| Production build, wall clock          | 7.794 s +/- 0.195 s (3 runs, caches cleared)                   |
| Dev server, cold to first page served | 10.5 s median                                                  |
| Built site, total                     | 5 HTML pages, 15.46 kB JS gzip, 3.94 kB CSS gzip, 128 KB fonts |

## Container image download cost, measured

Pulled from the Docker Hub API on 2026-12-05; these are compressed amd64 layer sizes, not on-disk size.

| Image                   | Tag           | Compressed |
| ----------------------- | ------------- | ---------- |
| `postgres`              | `18-alpine`   | 114 MB     |
| `postgres`              | `18`          | 160 MB     |
| `restatedev/restate`    | `1.8.1`       | 134 MB     |
| `quickwit/quickwit`     | `v0.9.3`      | 98 MB      |
| `electricsql/electric`  | `latest`      | 58 MB      |
| `dragonflydb/dragonfly` | `v1.27.1`     | 46 MB      |
| `authzed/spicedb`       | `latest`      | 29 MB      |
| `openfga/openfga`       | `latest`      | 26 MB      |
| `nats`                  | `2.15-alpine` | 11 MB      |

**Full profile download: 516 MB compressed.** At the measured 705 KB/s that is approximately
**12.5 minutes of download** before anything starts, and it is a one-time cost per image version.

No image has been pulled. Round 01 writes the Compose profiles; Round 04 pulls the first one.

## Infrastructure profiles

Profiles exist because the full architecture cannot run at once on 2 cores. Each profile names the
smallest set of services that makes a round's work possible.

| Profile         | Services                             | Download | Introduced                       |
| --------------- | ------------------------------------ | -------- | -------------------------------- |
| `core`          | none; the public site is static      | 0        | Round 01                         |
| `database`      | PostgreSQL                           | 114 MB   | Round 04                         |
| `authorization` | PostgreSQL, OpenFGA                  | 140 MB   | Round 05                         |
| `sync`          | PostgreSQL, Electric                 | 172 MB   | Round 07                         |
| `events`        | PostgreSQL, NATS                     | 125 MB   | Round 08                         |
| `workflows`     | PostgreSQL, NATS, Restate            | 259 MB   | Round 09                         |
| `search`        | PostgreSQL, search service, Quickwit | 212 MB   | Round 11                         |
| `cache`         | Dragonfly                            | 46 MB    | Round 15                         |
| `full`          | all of the above                     | 516 MB   | not recommended on this hardware |

### A note on RAM, and what is not claimed

Per-service memory consumption under real workload has **not** been measured, because no service has
been started. Published defaults are not measurements, so no RAM figures appear in the table above.
Each profile gets measured numbers in the round that introduces it, recorded here.

What can be said arithmetically: approximately 10 GiB is available, a dev server plus build peaks
around 0.5 GiB, and a Playwright run adds one browser process. That leaves real but finite headroom,
and it is why `full` is marked not recommended rather than given a number.

## Hosted cost

Deliberately empty. Pricing for Cloudflare R2, Workers, a managed Postgres, or any GPU inference is
**not** recorded here, because quoting prices from memory is exactly the kind of fabrication the
directive forbids, and provider pricing changes.

Before any hosted commitment, in the round that proposes it: read current pricing from the provider,
record the figure with the date and the page it came from, and get explicit authorization. Nothing in
this repository provisions a paid resource, and the deploy configuration targets no account.

`dawit.dev` is used throughout as the product identity. The domain has not been registered, purchased
or modified by this work. Note also that an earlier audit found the `dawit.dev` apex already attached
to an existing Vercel project, so any deployment work must start by establishing what currently serves
that hostname rather than assuming it is free.
