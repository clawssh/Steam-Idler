const SteamUser = require('steam-user');
const SteamTotp = require('steam-totp');
const inquirer = require('inquirer');

class SimpleSteamIdler {
    constructor() {
        this.client = null;
        this.isIdling = false;
        this.accounts = [];
        this.games = [
            { app_id: 730, name: 'Counter-Strike 2' },
            { app_id: 570, name: 'Dota 2' },
            { app_id: 440, name: 'Team Fortress 2' },
            { app_id: 252490, name: 'Rust' },
            { app_id: 271590, name: 'Grand Theft Auto V' },
            { app_id: 578080, name: 'PUBG: BATTLEGROUNDS' }
        ];
    }

    async start() {
        console.log('🎮 Simple Steam Idler');
        console.log('======================\n');

        const { action } = await inquirer.prompt([
            {
                type: 'list',
                name: 'action',
                message: 'What would you like to do?',
                choices: [
                    { name: '🚀 Start Idling', value: 'start' },
                    { name: '👤 Add Account', value: 'addAccount' },
                    { name: '📝 List Games', value: 'list' },
                    { name: '➕ Add Custom Game', value: 'add' },
                    { name: '❌ Exit', value: 'exit' }
                ]
            }
        ]);

        switch (action) {
            case 'start':
                await this.startIdling();
                break;
            case 'addAccount':
                await this.addAccount();
                await this.start();
                break;
            case 'list':
                this.listGames();
                await this.start();
                break;
            case 'add':
                await this.addCustomGame();
                await this.start();
                break;
            case 'exit':
                console.log('👋 Goodbye!');
                process.exit(0);
        }
    }

    async addAccount() {
        console.log('\n👤 Adding New Steam Account');
        console.log('============================\n');

        const { username, password, authMethod } = await inquirer.prompt([
            {
                type: 'input',
                name: 'username',
                message: 'Steam Username:',
                validate: input => input.trim().length > 0 ? true : 'Please enter username'
            },
            {
                type: 'password',
                name: 'password',
                message: 'Steam Password:',
                validate: input => input.length > 0 ? true : 'Please enter password'
            },
            {
                type: 'list',
                name: 'authMethod',
                message: 'Authentication Method:',
                choices: [
                    { name: '🔐 TOTP (Steam Guard)', value: 'totp' },
                    { name: '📱 Steam Guard Code', value: 'code' },
                    { name: '🔑 No Steam Guard', value: 'none' }
                ]
            }
        ]);

        let sharedSecret = null;
        let steamGuardCode = null;

        if (authMethod === 'totp') {
            const { secret } = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'secret',
                    message: 'Steam Guard Shared Secret:',
                    validate: input => input.trim().length > 0 ? true : 'Please enter shared secret'
                }
            ]);
            sharedSecret = secret.trim();
        } else if (authMethod === 'code') {
            const { code } = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'code',
                    message: 'Steam Guard Code:',
                    validate: input => input.trim().length > 0 ? true : 'Please enter code'
                }
            ]);
            steamGuardCode = code.trim();
        }

        // Store account info
        this.accounts.push({
            username,
            password,
            sharedSecret,
            authMethod
        });

        console.log(`✅ Account ${username} added successfully!`);
        console.log('💡 You can now use "Start Idling" to login with this account');
    }

    listGames() {
        console.log('\n📝 Available Games:');
        this.games.forEach((game, index) => {
            console.log(`  ${index + 1}. ${game.name} (${game.app_id})`);
        });
        console.log('');
    }

    async addCustomGame() {
        const { appId, name } = await inquirer.prompt([
            {
                type: 'input',
                name: 'appId',
                message: 'Enter Steam App ID:',
                validate: input => !isNaN(input) ? true : 'Please enter a valid number'
            },
            {
                type: 'input',
                name: 'name',
                message: 'Enter game name:',
                validate: input => input.trim().length > 0 ? true : 'Please enter a game name'
            }
        ]);

        this.games.push({ app_id: parseInt(appId), name: name.trim() });
        console.log(`✅ Added ${name} (${appId})`);
    }

    async startIdling() {
        if (this.isIdling) {
            console.log('⚠️  Already idling!');
            return;
        }

        if (this.accounts.length === 0) {
            console.log('❌ No accounts added yet! Please add an account first.');
            return;
        }

        // Select account if multiple exist
        let selectedAccount;
        if (this.accounts.length === 1) {
            selectedAccount = this.accounts[0];
        } else {
            const { accountIndex } = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'accountIndex',
                    message: 'Select account to use:',
                    choices: this.accounts.map((acc, index) => ({
                        name: acc.username,
                        value: index
                    }))
                }
            ]);
            selectedAccount = this.accounts[accountIndex];
        }

        const { selectedGames } = await inquirer.prompt([
            {
                type: 'checkbox',
                name: 'selectedGames',
                message: 'Select games to idle:',
                choices: this.games.map(game => ({
                    name: `${game.name} (${game.app_id})`,
                    value: game.app_id,
                    checked: true
                }))
            }
        ]);

        if (selectedGames.length === 0) {
            console.log('❌ Please select at least one game');
            return;
        }

        console.log('\n🚀 Starting Steam idler...');
        console.log(`🔐 Logging in as ${selectedAccount.username}...`);
        await this.login(selectedAccount, selectedGames);
    }

    async login(account, games) {
        this.client = new SteamUser();

        this.client.on('loggedOn', () => {
            console.log('✅ Successfully logged into Steam!');
            // Now that we're logged in, start idling
            this.startIdlingAfterLogin(games);
        });

        this.client.on('steamGuard', (domain, callback) => {
            if (account.steamGuardCode) {
                callback(account.steamGuardCode);
            } else if (account.sharedSecret) {
                const code = SteamTotp.generateAuthCode(account.sharedSecret);
                callback(code);
            } else {
                console.log('❌ Steam Guard required but no code/secret provided');
                process.exit(1);
            }
        });

        this.client.on('error', (err) => {
            console.error('❌ Steam error:', err.message);
            process.exit(1);
        });

        this.client.on('disconnected', () => {
            console.log('🔌 Disconnected from Steam');
            this.isIdling = false;
        });

        const logOnOptions = {
            accountName: account.username,
            password: account.password
        };

        if (account.steamGuardCode) {
            logOnOptions.authCode = account.steamGuardCode;
        } else if (account.sharedSecret) {
            logOnOptions.twoFactorCode = SteamTotp.generateAuthCode(account.sharedSecret);
        }

        this.client.logOn(logOnOptions);
    }

    startIdlingAfterLogin(games) {
        this.isIdling = true;
        console.log('🎮 Starting to idle...');
        
        // Set online status
        this.client.setPersona(SteamUser.EPersonaState.Online);
        
        // Start idling the selected games
        this.client.gamesPlayed(games);
        
        console.log(`✅ Now idling ${games.length} game(s):`);
        games.forEach(appId => {
            const game = this.games.find(g => g.app_id === appId);
            console.log(`  🎯 ${game ? game.name : `Game ${appId}`}`);
        });

        console.log('\n💡 Press Ctrl+C to stop idling');
        
        // Keep the process alive
        setInterval(() => {
            if (this.isIdling) {
                console.log('⏰ Still idling... (Press Ctrl+C to stop)');
            }
        }, 60000); // Show status every minute
    }

    stopIdling() {
        if (this.client && this.isIdling) {
            this.client.gamesPlayed([]);
            this.client.logOff();
            this.isIdling = false;
            console.log('🛑 Stopped idling');
        }
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down...');
    if (global.idler) {
        global.idler.stopIdling();
    }
    process.exit(0);
});

// Start the application
const idler = new SimpleSteamIdler();
global.idler = idler;
idler.start();
