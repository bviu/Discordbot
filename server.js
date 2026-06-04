require('dotenv').config();

const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

const API_KEY = process.env.API_KEY;

let statusData = {
    ovh: {
        status: 'Online',
        updated: new Date().toISOString()
    },
    path: {
        status: 'Online',
        updated: new Date().toISOString()
    }
};

function auth(req, res, next) {
    const key = req.headers['x-api-key'];

    if (key !== API_KEY) {
        return res.status(401).json({
            success: false,
            error: 'Invalid API Key'
        });
    }

    next();
}

app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        data: statusData
    });
});

app.post('/api/status/ovh', auth, (req, res) => {
    const { status } = req.body;

    statusData.ovh = {
        status,
        updated: new Date().toISOString()
    };

    res.json({
        success: true,
        message: 'OVH status updated'
    });
});

app.post('/api/status/path', auth, (req, res) => {
    const { status } = req.body;

    statusData.path = {
        status,
        updated: new Date().toISOString()
    };

    res.json({
        success: true,
        message: 'Path status updated'
    });
});

app.listen(process.env.PORT, () => {
    console.log(`Status API running on port ${process.env.PORT}`);
});