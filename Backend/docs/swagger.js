import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "ChildCareApp API",
      version: "1.0.0",
      description: "API documentation for ChildCareApp backend"
    },
    servers: [
      { url: "http://localhost:8000", description: "Local server" }
    ],
    components: {
      schemas: {
        UserSignup: {
          type: "object",
          required: ["firstName", "lastName", "age", "email", "password", "phoneNumber"],
          properties: {
            firstName: { type: "string" },
            middleName: { type: "string" },
            lastName: { type: "string" },
            age: { type: "integer", example: 30 },
            phoneNumber: { type: "string", example: "9876543210" },
            email: { type: "string", format: "email", example: "user@example.com" },
            password: { type: "string", format: "password" },
            role: { type: "string", enum: ["Parent", "Caretaker"], default: "Parent" }
          }
        },
        ShortUrlRequest: {
          type: "object",
          required: ["url"],
          properties: {
            url: { type: "string", format: "uri", example: "https://example.com/some/path" }
          }
        },
        ShortUrlResponse: {
          type: "object",
          properties: {
            id: { type: "string", example: "a1B2c3D4" }
          }
        },
        VisitRecord: {
          type: "object",
          properties: {
            timestamp: { type: "integer", description: "UNIX ms timestamp" }
          }
        },
        UrlAnalyticsResponse: {
          type: "object",
          properties: {
            totalClicks: { type: "integer" },
            analytics: {
              type: "array",
              items: { $ref: "#/components/schemas/VisitRecord" }
            }
          }
        }
      }
    },
    paths: {
      "/signUp": {
        post: {
          tags: ["Auth"],
          summary: "Register a new user",
          requestBody: {
            required: true,
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/UserSignup" } }
            }
          },
          responses: {
            "201": { description: "User created successfully" },
            "400": { description: "Bad request / validation failed" },
            "409": { description: "Conflict (e.g. email or phone exists)" }
          }
        }
      },
      "/urls": {
        post: {
          tags: ["URLs"],
          summary: "Generate a short URL",
          requestBody: {
            required: true,
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/ShortUrlRequest" } }
            }
          },
          responses: {
            "200": {
              description: "Short URL created",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ShortUrlResponse" } } }
            },
            "400": { description: "Bad request" }
          }
        }
      },
      "/urls/analytics/{shortId}": {
        get: {
          tags: ["URLs"],
          summary: "Get analytics for a short URL",
          parameters: [
            {
              name: "shortId",
              in: "path",
              required: true,
              schema: { type: "string" }
            }
          ],
          responses: {
            "200": {
              description: "Analytics returned",
              content: { "application/json": { schema: { $ref: "#/components/schemas/UrlAnalyticsResponse" } } }
            },
            "404": { description: "Short URL not found" }
          }
        }
      }
    }
  },
  apis: [] // you can add "./routes/*.js" or "./controllers/*.js" if you use JSDoc comments
};

const swaggerSpec = swaggerJsdoc(options);
export default swaggerSpec;