import {
  getAuthDebug,
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../services/authService.js";

export async function register(req, res) {
  try {
    const user = await registerUser(req.body);
    return res.status(201).json(user);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function login(req, res) {
  try {
    const result = await loginUser(req.body);
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function logout(req, res) {
  try {
    const authorization = req.headers.authorization || "";
    const token = authorization.replace("Bearer ", "").trim();
    await logoutUser(token);
    return res.status(200).json({ message: "Logged out successfully." });
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function me(req, res) {
  try {
    const authorization = req.headers.authorization || "";
    const token = authorization.replace("Bearer ", "").trim();
    const user = await getCurrentUser(token);
    return res.status(200).json(user);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function debugAuth(req, res) {
  try {
    const debug = await getAuthDebug(req.auth.token);
    return res.status(200).json(debug);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}
