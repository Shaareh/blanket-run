# Blanket Run — Winter Aid Manager

A small React application for tracking winter donations, shelter requests and deliveries.

## 1. Run locally first

Requirements: Node.js 22 or newer and VS Code.

1. Extract the ZIP.
2. Open the `blanket-run` folder in VS Code.
3. Open the terminal in VS Code.
4. Run:

```bash
npm install
npm run dev
```

5. Open the local URL printed by Vite (usually `http://localhost:5173`).

The app starts in **Local demo mode**. It stores data in your browser's local storage, so you can test it without creating an AWS account or configuring a backend.

### Try these features

- Add a donation from the Overview or Inventory page.
- Create a shelter request.
- Go to Shelter Requests and select **Mark delivered**.
- Confirm the inventory quantity decreases and a delivery appears in Delivery History.
- Refresh the page; local demo data should remain saved.

Use **Restore sample data** at the bottom of a page to restore the original sample data.

## 2. AWS deployment (do this after local testing)

The AWS backend uses:
- AWS Lambda (Node.js)
- Amazon API Gateway (HTTP API)
- Amazon DynamoDB

The frontend is intended to be hosted on AWS Amplify.

### AWS backend prerequisites

Install and configure:
- AWS CLI
- AWS SAM CLI
- Node.js 22+

Configure AWS CLI with an IAM identity that is allowed to create the resources in this template. Never share access keys or paste them into source files.

### Deploy the backend

From the project folder:

```bash
cd backend
sam build
sam deploy --guided
```

During the guided deployment:
- Stack name: `blanket-run`
- AWS Region: choose a region close to you, such as `ap-south-1` if available for the required services.
- Confirm changes before deploy: `Y`
- Allow SAM to create IAM roles: `Y`
- Save arguments to configuration file: `Y`

When deployment finishes, copy the `ApiUrl` output. It will look like an API Gateway URL.

### Connect the frontend to the AWS API

In the main project folder, create a file named `.env.production`:

```env
VITE_API_BASE_URL=https://YOUR_API_ID.execute-api.YOUR_REGION.amazonaws.com
```

Replace the example URL with the exact `ApiUrl` output from SAM. Do not add a trailing slash.

Then run:

```bash
npm run build
```

### Deploy the frontend with Amplify

1. Push the project to a GitHub repository.
2. Open AWS Amplify in the AWS Console.
3. Choose **New app / Host web app**.
4. Connect your GitHub repository and select its branch.
5. Set the app root to the project root (the folder containing `package.json`).
6. Build command: `npm run build`
7. Output directory: `dist`
8. Add the environment variable `VITE_API_BASE_URL` with your API Gateway URL in Amplify's environment variables.
9. Save and deploy.

After deployment, open the Amplify URL and test adding a donation, creating a request and marking it delivered. Refresh the page to confirm data is coming back from DynamoDB.

## 3. Important notes

- The app deliberately works locally first using browser local storage. Local demo data is separate from AWS data.
- The AWS version is activated only when `VITE_API_BASE_URL` is set.
- The backend is a learning/hackathon starter, not a production charity-management system. It has no user authentication or role permissions.
- The current sample shelters and counts are fictional demonstration data.
- The API currently uses broad CORS origins to make the hackathon setup straightforward. For a real public service, restrict CORS and add authentication.
- AWS may charge for resources beyond any promotional credits. Check the AWS Billing console and delete the CloudFormation stack when you no longer need the deployment.
- Do not commit AWS credentials, `.env` secrets, or access keys to GitHub.
