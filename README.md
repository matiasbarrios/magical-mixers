# Magical Mixers

[![npm version](https://img.shields.io/npm/v/magical-mixers)](https://www.npmjs.com/package/magical-mixers)

An open-source engine for communicating with Behringer and Midas digital mixers in Node.js.

This library is the **core communication layer** in [Magical Mixing Console](https://github.com/matiasbarrios/magical-mixing-console), a cross-platform open source application for remote control of digital mixers.

Projects that started from it:
* [YAMC](https://yamc.app), an independent commercial mixing console application originally based on Magical Mixing Console and magical-mixers, now maintaining its own modified communication engine.

It is designed to be reusable in other tools or custom workflows that need to interact with compatible digital audio consoles.

Built with ❤️ by Matías Barrios in Piriápolis, Uruguay 🇺🇾. Aguante la música ✨

Special thanks to **[Patrick-Gilles Maillot](https://github.com/pmaillot)** for all his documentation and emulators of the Behringer consoles.


## Features

- 🧠 Provides a high-level abstraction layer over digital mixers, allowing applications to interact with them through a unified and simplified interface, regardless of specific model details.
- 🔌 Communication with digital mixers over LAN/WLAN.
- ⚡ Real-time bidirectional message handling.
- 🧱 Modular structure for easy extension and customization.
- 🧰 Used in production by [Magical Mixing Console](https://github.com/matiasbarrios/magical-mixing-console).


## Supported Mixers

Currently supports:

* Behringer X Air series (XR12, XR16, XR18, X18).
* Midas M Air series (MR12, MR18).
* Behringer X32 series (X32, X32 Compact, X32 Producer, X32 Rack, X32 Core).
* Midas M32 series (M32, M32R, M32C).

Let's hope more models and brands will be supported in the future!

## Development

### Clone and install
```bash
git clone https://github.com/matiasbarrios/magical-mixers.git
cd magical-mixers
npm install
```

### Searching for devices

You can run LAN searches for devices with the following script in the examples folder:

```bash
node src/examples/search.js
```

If you're having connection problems with your device, this script will help debug what's going on.


### Virtual device

If you don't own a supported digital mixer, you can run a virtual one:

```bash
npm run x18   # X Air, listens on 127.0.0.1:10024
npm run x32   # X32, listens on 127.0.0.1:10023
```

From code, `x18Run`, `xr12Run` and `x32Run` start a virtual desk, and `x18Stop`, `xr12Stop` and `x32Stop` stop it. Installed as a package, `npx x18-mixer` and `npx x32-mixer` do the same from the command line.


### Has, get, set

The following code can be found in `src/examples/busName.js`. It shows how to connect to a device, get the main bus name, edit it, and get notifications every time it is edited.

Run it from the command line:

```bash
node src/examples/busName.js 127.0.0.1 10024
```

```js
// Requirements
import { searchNew, initialize } from '../core/index.js';
import { isValidIP, isValidPort } from '../core/helpers/values.js';


// Internal
const disconnect = async (device) => {
    await device.dispose();
    console.log('Disconnecting, bye bye!');
    process.exit(0);
};


const readWriteBusName = async (device) => {
    const mainBusId = device.features.bus.options.find(b => b.type === 'main').id;

    // Does the device have buses? It should!
    device.features.bus.name.has(mainBusId, (has) => {
        if (!has) {
            console.error('Main bus not found');
            setTimeout(() => disconnect(device), 1);
            return;
        }

        // Get the main bus name
        // Every time it's edited this will run
        device.features.bus.name.get(mainBusId, (name) => {
            console.log(`Main bus name: ${name}`);
        });

        // Edit it it two times, every time it should be printed
        setTimeout(() => {
            device.features.bus.name.set(mainBusId, 'The Great Main Bus');
        }, 3000);

        setTimeout(async () => {
            device.features.bus.name.set(mainBusId, 'The Main Bus');
            // Once finished, disconnect
            await disconnect(device);
        }, 6000);
    });
};


const onDeviceFound = search => async (data) => {
    const device = await search.getFound(data.ip, data.port);
    await device.connect();
    await search.stop();
    console.log(`Device found on ${data.ip}:${data.port}`);
    await readWriteBusName(device);
};


// Main
const main = async () => {
    const ip = process.argv.length > 2 ? process.argv[2] : null;
    const port = process.argv.length > 3 ? process.argv[3] : null;

    if (!isValidIP(ip) || !isValidPort(port)) {
        console.error('Invalid IP or port');
        process.exit(1);
    }

    console.log(`Searching for ${ip}:${port}`);
    initialize();
    const search = searchNew();
    await search.inIPPort(ip, port, onDeviceFound(search), async () => {
        await search.stop();
        console.error('Device not found');
        process.exit(1);
    });
};


// Run
main();
```

If you want to develop the communication with a new device brand/model, you'll have to copy the structure of `src/core/drivers/xair` and implement the interaction for each feature. With the shown example, you can test the feature. Good luck!


## Package installation

If you want to develop your own app that can handle the digital mixers supported, install the library:

```bash
npm install magical-mixers
```

### Hello World

You'll also be able to connect to the device and access its features:

```js
// Requirements
import { initialize, searchNew } from 'magical-mixers';


// Internal
const disconnect = async (device) => {
    await device.dispose();
    console.log('Disconnecting, bye bye!');
    process.exit(0);
};


const readWriteBusName = async (device) => {
    const mainBusId = device.features.bus.options.find(b => b.type === 'main').id;

    // Does the device have buses? It should!
    device.features.bus.name.has(mainBusId, (has) => {
        if (!has) {
            console.error('Main bus not found');
            setTimeout(() => disconnect(device), 1);
            return;
        }

        // Get the main bus name
        // Every time it's edited this will run
        device.features.bus.name.get(mainBusId, (name) => {
            console.log(`Main bus name: ${name}`);
        });

        // Edit it it two times, every time it should be printed
        setTimeout(() => {
            device.features.bus.name.set(mainBusId, 'The Great Main Bus');
        }, 3000);

        setTimeout(async () => {
            device.features.bus.name.set(mainBusId, 'The Main Bus');
            // Once finished, disconnect
            await disconnect(device);
        }, 6000);
    });
};


const onDeviceFound = search => async (data) => {
    const device = await search.getFound(data.ip, data.port);
    await device.connect();
    await search.stop();
    console.log(`Device found on ${data.ip}:${data.port}`);
    await readWriteBusName(device);
};


// Main
const main = async () => {
    const ip = '127.0.0.1';
    const port = 10024;

    console.log(`Searching for ${ip}:${port}`);
    initialize();
    const search = searchNew();
    await search.inIPPort(ip, port, onDeviceFound(search), async () => {
        await search.stop();
        console.error('Device not found');
        process.exit(1);
    });
};


// Run
main();
```


## API Reference

Coming soon – in the meantime, see the source code and join the [Discord](https://discord.gg/Zw3b4DEqbM) community.


## Contributing

Questions and architecture help → [Discussions](https://github.com/matiasbarrios/magical-mixers/discussions). Bugs and scoped work → [Issues](https://github.com/matiasbarrios/magical-mixers/issues/new/choose). You can also join our [Discord](https://discord.gg/Zw3b4DEqbM) server.

See **[CONTRIBUTING.md](CONTRIBUTING.md)** for setup, layer guide, tests, and PR notes. This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md).

## License

Apache License 2.0 — see [LICENSE](LICENSE).
