# Tram departures for Home Assistant

Open your front door and the next trams appear as a Live Activity on your iPhone. Tap it to open a departure board in Home Assistant.

```
1️⃣ Vellmar 4′ · ~19′
7️⃣ Wolfsa. 2′  3️⃣ Ihring. 9′
4️⃣ Kaufungen ~12′
```

`~` means timetable only, without live data.

<img src="docs/board.png" width="320" alt="Departure board with line colours, delays and arrival times">

- **Live Activity:** refreshes every minute and disappears after 5 minutes
- **Departure board:** line colours, delays, cancellations, and arrival times at stops you choose
- **Diversions:** a warning icon if a tram skips one of those stops
- **No background polling:** data is fetched only while the Live Activity or the board is visible

It is plain YAML plus one JavaScript file, with no build step. The example is set up for Kassel, Germany. The board's interface is in German.

## Requirements

- Home Assistant 2026.7 or later (tested with 2026.12.2)
- Home Assistant iOS app with Live Activities, iOS 17.2 or later (tested with app 2026.12.0)
- A door sensor, or any other trigger you like
- A stop covered by [Transitous](https://transitous.org/sources/)

## Installation

1. Copy `packages/` and `www/` into your Home Assistant config folder, next to `configuration.yaml`.
2. Enable packages in `configuration.yaml`. If you already have a `homeassistant:` block, add only the second line to it:

   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```

3. Copy the line from `secrets.yaml.example` into your `secrets.yaml` and add your contact address.
4. Adjust the places marked `CHANGE` in both package files.
5. Restart Home Assistant.

To use only the Live Activity, leave out `tram_board.yaml` and `www/`, and remove the `url: /tram` line.

## Find your stops

Search for your stop, including the city:

```sh
curl -G "https://api.transitous.org/api/v1/geocode" \
  -A "ha-tram-live-activity/1.0 (you@example.com)" \
  -d type=STOP --data-urlencode "text=Kassel Am Stern"
```

Use the complete `id`, for example `de-DELFI_de:06611:200004::A`. Then list its departures to see the lines and directions:

```sh
curl -G "https://api.transitous.org/api/v6/stoptimes" \
  -A "ha-tram-live-activity/1.0 (you@example.com)" \
  -d n=40 -d mode=TRAM --data-urlencode "stopId=de-DELFI_de:06611:200004::A"
```

| Field | Used for |
|---|---|
| `displayName` | `line` in `hide`, first part of the `via` keys |
| `directionId` | `direction` in `hide`, second part of the `via` keys, `id` in `directions` |
| `headsign` | `short_names` |

For other cities, also change `city_prefix`, `ignore_lines` and `short_names`. For buses or trains, change `mode=TRAM` in the `rest_command` URLs.

## Changing things later

| Change | What to do |
|---|---|
| Automation | Reload automations |
| Stops, directions, arrival times, short names | Reload scripts |
| `tram-board.js` | Raise the number after `?v=` in `tram_board.yaml`, then restart |

## Good to know

- The iOS app shows one title line and two text lines, so keep it to three rows in total.
- iOS limits how often Live Activities can start. After many tests in a row, new ones may silently not appear for a while.
- Some stops report line `0`, which looks like depot runs. It is hidden through `ignore_lines`.

## Data and usage rules

Departures come from [Transitous](https://transitous.org), a community-run service. See its [data sources](https://transitous.org/sources/) and [API documentation](https://transitous.org/api/).

The API is for non-commercial use, comes without an availability guarantee, and expects a contact address in the `User-Agent`. Talk to the Transitous team before using it in anything that causes a lot of requests.

## License

[MIT](LICENSE) for the code. The departure data is covered by the terms of its sources.
