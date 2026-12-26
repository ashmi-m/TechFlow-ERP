

const express = require("express");
const { google } = require("googleapis");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const { protect, authorize } = require("../middleware/authMiddleware");
const { encryptToken } = require("../utils/googleTokenCrypto");

const router = express.Router();

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

// Step 1: Admin connects Google account
router.get(
  "/connect",
  protect,
  authorize("admin"),
  (req, res) => {
    try {
      const state = jwt.sign(
        { userId: req.user.userId, purpose: "google-connect" },
        process.env.JWT_SECRET,
        { expiresIn: "10m" }
      );

      const authUrl = oauth2Client.generateAuthUrl({
        access_type: "offline",
        prompt: "consent",
        scope: [
          "https://www.googleapis.com/auth/calendar.events",
          "https://www.googleapis.com/auth/userinfo.email",
        ],
        state,
      });

    res.json({
  success: true,
  authUrl,
});
    } catch (error) {
      console.error("Google connection error:", error.message);
      res.status(500).send("Unable to connect Google account.");
    }
  }
);

// Step 2: Google redirects here after permission
router.get("/callback", async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.status(400).send("Google account connection was cancelled.");
    }

    if (!code || !state) {
      return res.status(400).send("Invalid Google OAuth response.");
    }

    const decoded = jwt.verify(state, process.env.JWT_SECRET);

    if (decoded.purpose !== "google-connect") {
      return res.status(400).send("Invalid connection request.");
    }

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    if (!tokens.refresh_token) {
      return res.status(400).send(
        "Google did not provide a refresh token. Please try connecting again."
      );
    }

    const oauth2 = google.oauth2({
      auth: oauth2Client,
      version: "v2",
    });

    const { data } = await oauth2.userinfo.get();

    const encryptedRefreshToken = encryptToken(tokens.refresh_token);

    const user = await User.findById(decoded.userId);

    if (!user || user.role !== "admin") {
      return res.status(403).send("Admin account not found.");
    }

    user.googleAccount = {
      email: data.email,
      refreshTokenEncrypted: encryptedRefreshToken,
      connected: true,
    };

    await user.save();

    res.send(`
      <h2>Google Account Connected Successfully!</h2>
      <p>You can close this page and return to TechFlow ERP.</p>
    `);
  } catch (error) {
    console.error("Google OAuth callback error:", error.message);
    res.status(500).send(
      "Google account connection failed. Please try again."
    );
  }
});


// Check Google account connection status
router.get(
  "/status",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const user = await User.findById(req.user.userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found",
        });
      }

      return res.status(200).json({
        success: true,
        connected: user.googleAccount?.connected || false,
        email: user.googleAccount?.email || "",
      });
    } catch (error) {
      console.error("Google status error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to check Google connection status",
      });
    }
  }
);
// Disconnect Google account
router.delete(
  "/disconnect",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const user = await User.findById(req.user.userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found",
        });
      }

      user.googleAccount = {
        email: "",
        refreshTokenEncrypted: "",
        connected: false,
      };

      await user.save();

      res.status(200).json({
        success: true,
        message: "Google account disconnected successfully",
      });
    } catch (error) {
      console.error("Google disconnect error:", error.message);

      res.status(500).json({
        success: false,
        message: "Unable to disconnect Google account",
      });
    }
  }
);
module.exports = router;