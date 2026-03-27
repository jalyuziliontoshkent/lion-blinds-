const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');

const readDB = (filename) => {
    try {
        const filePath = path.join(dataDir, filename);
        if (!fs.existsSync(filePath)) return [];
        const data = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        console.error(`Error reading ${filename}`, e);
        return [];
    }
};

const writeDB = (filename, data) => {
    try {
        const filePath = path.join(dataDir, filename);
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
        return true;
    } catch (e) {
        console.error(`Error writing ${filename}`, e);
        return false;
    }
};

// Simple ID generator without needing uuid package
const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

module.exports = {
    readDB,
    writeDB,
    generateId
};
