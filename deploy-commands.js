require('dotenv').config();

const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const commands = [];

if (!process.env.TOKEN) {
    console.error('❌ TOKEN is missing from .env');
    process.exit(1);
}

if (!process.env.CLIENT_ID) {
    console.error('❌ CLIENT_ID is missing from .env');
    process.exit(1);
}

console.log('🔄 Collecting slash command JSON data...');

const scanFolder = (folderPath) => {
    if (!fs.existsSync(folderPath)) return;

    const files = fs.readdirSync(folderPath);

    for (const file of files) {
        const fullPath = path.join(folderPath, file);

        if (fs.statSync(fullPath).isDirectory()) {
            scanFolder(fullPath);
            continue;
        }

        if (!file.endsWith('.js')) continue;

        try {
            delete require.cache[require.resolve(fullPath)];

            const command = require(fullPath);

            if (command?.data?.toJSON) {
                commands.push(command.data.toJSON());
                console.log(`   ✅ Loaded: /${command.data.name}`);
            }
        } catch (err) {
            console.error(`❌ Failed to load ${fullPath}`);
            console.error(err);
        }
    }
};

scanFolder(path.join(__dirname, 'src'));

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log(`\n📡 Deploying ${commands.length} slash commands...`);

        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands }
        );

        console.log('✅ Successfully deployed all slash commands!');
    } catch (error) {
        console.error('❌ Deployment failed:');
        console.error(error);
    }
})();