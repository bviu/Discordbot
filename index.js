require('dotenv').config();
const { Client, GatewayIntentBits, Collection, MessageFlags, Events } = require('discord.js');
const fs = require('fs');
const path = require('path');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers, 
    GatewayIntentBits.GuildMessageReactions
  ]
});

// Server Configurations
const WELCOME_CHANNEL_ID = '1511192480580632586'; 
const SUPPORT_CHANNEL_ID = '1510915417236045887'; 
const UNVERIFIED_ROLE_ID = '1511207314969854062'; // 👈 Put your actual Unverified role ID here

client.commands = new Collection();
console.log('🔄 Deep scanning all src folders for commands...');

const srcFolder = __dirname; 

// Included 'giveaway' directly in the folder scan profile matching your folder drop
const targetFolders = ['commands', 'staff', 'utils', 'vpn', 'giveaway'];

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
            loadCommand(path.join(itemPath, file), `${folder}/${item}`);
          }
        } else if (item.endsWith('.js')) {
          loadCommand(itemPath, folder);
        }
      } catch (err) {
        console.error(`⚠️ Error scanning path ${itemPath}:`, err.message);
      }
    });
  }
});

function loadCommand(filePath, category) {
  try {
    const command = require(filePath);
    if (command.data && typeof command.execute === 'function') {
      client.commands.set(command.data.name, command);
      console.log(`   ✅ Loaded: [${category}] /${command.data.name}`);
    }
  } catch (error) {
    console.error(`   ❌ Error loading ${path.basename(filePath)}:`, error.message);
  }
}

// Fixed the v15 ready warning issue using Events.ClientReady
client.once(Events.ClientReady, () => {
  console.log(`\n🚀 Bot is online as ${client.user.tag}`);
  console.log(`📊 Global commands cached in memory: ${client.commands.size}\n`);
});

// Welcome Messages + Automatic Join Role Assignment System
client.on('guildMemberAdd', async (member) => {
    // 1. AUTOMATIC UNVERIFIED ROLE ASSIGNMENT WHEN JOINING
    const startingRole = member.guild.roles.cache.get(UNVERIFIED_ROLE_ID);
    if (startingRole) {
        await member.roles.add(startingRole).catch(err => console.error('❌ Couldn\'t assign unverified join role:', err.message));
    }

    // 2. WELCOME EMBED SYSTEM
    const welcomeChannel = member.guild.channels.cache.get(WELCOME_CHANNEL_ID);
    if (!welcomeChannel) return;

    const embed = {
        color: 0x00ff00,
        title: '🎉 Welcome to InphectVPN!',
        description: `Hey <@${member.id}>, welcome aboard!\n\n` +
                    `InphectVPN provides high-performance, budget-friendly solutions in **VPS**, **Web Dedicated Servers**, and **Colocation**.\n\n` +
                    `• Visit our website: [InphectVPN.com](https://inphectvpn.com)\n` +
                    `• Need help? Head to the <#${SUPPORT_CHANNEL_ID}> channel!`,
        timestamp: new Date(),
        footer: { text: `Member #${member.guild.memberCount}` }
    };

    try { 
        await welcomeChannel.send({ embeds: [embed] }); 
    } catch (err) {
        console.error('❌ Failed sending welcome message:', err.message);
    }
});

// Merged Router Interaction Handler Engine
client.on('interactionCreate', async interaction => {
    
    // --- 1. SLASH COMMANDS HANDLER ---
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return interaction.reply({ content: '❌ Command not found!', ephemeral: true });

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(`❌ Error executing /${interaction.commandName}:`, error);
            
            const errorPayload = { content: '⚠️ There was an error executing this command!', flags: [MessageFlags.Ephemeral] };
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(errorPayload).catch(() => null);
            } else {
                await interaction.reply(errorPayload).catch(() => null);
            }
        }
        return;
    }

    // --- 2. BUTTONS HANDLER ---
    if (interaction.isButton()) {
        // Intercept Verification button clicks
        if (interaction.customId.startsWith('verify_user')) {
            const verifyCommand = client.commands.get('verify-setup');
            if (verifyCommand) {
                try {
                    await verifyCommand.execute(interaction);
                } catch (error) {
                    console.error('❌ Error forwarding verification interaction:', error);
                }
            } else {
                return interaction.reply({ content: '❌ Verification command handler module is offline.', ephemeral: true });
            }
            return;
        }

        // Intercept Giveaway entries clicks
        if (interaction.customId === 'giveaway_enter') {
            const giveawayCommand = client.commands.get('giveaway');
            if (giveawayCommand) {
                try {
                    await giveawayCommand.execute(interaction);
                } catch (error) {
                    console.error('❌ Error forwarding giveaway interaction:', error);
                }
            } else {
                return interaction.reply({ content: '❌ Giveaway command handler is offline or missing.', ephemeral: true });
            }
            return;
        }
    }
});

client.login(process.env.TOKEN);