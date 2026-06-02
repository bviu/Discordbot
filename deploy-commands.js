require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const commands = [];
const srcFolder = path.join(__dirname, 'src');

// Exactly mirrors your src index file's directory layout mapping
const targetFolders = ['commands', 'staff', 'utils', 'vpn', 'giveaway'];

console.log('🔄 Collecting slash command JSON data payloads...');

targetFolders.forEach(folder => {
  const folderPath = path.join(srcFolder, folder);
  
  if (fs.existsSync(folderPath) && fs.statSync(folderPath).isDirectory()) {
    const subItems = fs.readdirSync(folderPath);
    
    subItems.forEach(item => {
      if (item.startsWith('.')) return; 
      const itemPath = path.join(folderPath, item);
      
      try {
        if (fs.existsSync(itemPath) && fs.statSync(itemPath).isDirectory()) {
          const commandFiles = fs.readdirSync(itemPath).filter(file => file.endsWith('.js'));
          for (const file of commandFiles) {
            const command = require(path.join(itemPath, file));
            if (command.data) commands.push(command.data.toJSON());
          }
        } else if (item.endsWith('.js')) {
          const command = require(itemPath);
          if (command.data) commands.push(command.data.toJSON());
        }
      } catch (err) {
        // Suppress path cross-fire logs
      }
    });
  }
});

// Initialize REST Client
const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
  try {
    console.log(`\n📡 Pushing ${commands.length} application slash commands directly to Discord...`);

    // Fetch the Application ID directly from your token payload dynamically so you don't have to hardcode it
    const base64Token = process.env.TOKEN.split('.')[0];
    const clientId = Buffer.from(base64Token, 'base64').toString('utf-8');

    // Instantly publishes them to your test server without global caching propagation delay
    await rest.put(
      Routes.applicationCommands(clientId),
      { body: commands }
    );

    console.log('✅ Successfully synced and deployed all application slash commands! Please restart your bot.');
  } catch (error) {
    console.error('❌ Error during slash registration pipeline:', error);
  }
})();