import { verifyAccessToken } from "../security/index.js";
import { ApiError } from "../utils/index.js";

// ! MIDDLEWARE TO AUTHENTICATE ACCESS TOKEN
const authenticate = (req, res, next) => {

  // Extract the token from the Authorization header
  const authHeader = req.headers.authorization;

  let token = null;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  }
  // SSE fallback: EventSource cannot set custom headers, so allow ?token= query
  if (!token && typeof req.query.token === "string" && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return next(new ApiError(401, "Access token missing"));
  }

  try {

    // Verify the token and decode the payload
    const decoded = verifyAccessToken(token);

    // Attach the decoded user information to the request object for use in subsequent middleware or route handlers
    req.user = decoded;

    // Call the next middleware to continue processing the request if the token is valid
    next();
  } catch (err) {

    // If the token is invalid or expired, return a 401 Unauthorized error
    return next(new ApiError(401, "Invalid or expired access token"));
  }
};

export default authenticate;