# Romande Energie

Tariffs and consumption of your Romande Energie customer area, in Gladys (Switzerland, cloud).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Romande Energie** and click **Install**.
3. Wait for the container to start.

## Configuration

Open the **Configuration** tab and enter the e-mail and password of your Romande Energie customer area, then the refresh interval (15 minutes minimum, one hour by default). Use **Test the connection** to check them. The credentials are only sent to Romande Energie.

## Devices

The **Romande Energie** device appears in the Discovery tab. It holds the high and low tariffs (CHF/kWh), the total consumption and the daily consumption (kWh), refreshed at the chosen interval.

## Scenes and dashboards

- **Trigger «Tariff changed»**: fired when the high or low tariff differs from the previous reading (variables: new and previous tariffs).
- **Action «Refresh Romande Energie data»**: reads the customer area now and returns the tariffs and consumption.
- **Widget «Romande Energie»**: tariffs, daily consumption, customer area status and a refresh button.

## Limits

Romande Energie publishes no public API: the integration reads the customer area web service, which may change without notice. Only Swiss customers are concerned.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-romande-energie/issues).
