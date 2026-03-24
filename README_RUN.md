# How to Run Virtual ICU Project

## Prerequisites
- Node.js installed (v16 or higher recommended)
- MongoDB installed and running locally on port 27017 (or update `.env` in server)

## Setup Instructions

1. **Unzip the project**
   Extract the contents of `virtual_icu_project.zip` to a folder.

2. **Server Setup**
   Open a terminal and run:
   ```bash
   cd server
   npm install
   ```
   *Note: Ensure you have a `.env` file in the `server` directory with `PORT`, `MONGO_URI`, and `JWT_SECRET` defined. Example:*
   ```
   PORT=5002
   MONGO_URI=mongodb://localhost:27017/virtual_icu
   JWT_SECRET=your_secret_key
   ```

3. **Client Setup**
   Open a new terminal tab/window and run:
   ```bash
   cd client
   npm install
   ```

## Running the Application

1. **Start the Backend (Server)**
   In the `server` terminal:
   ```bash
   npm run dev
   ```
   *Expected output: Server running on port 5002*

2. **Start the Frontend (Client)**
   In the `client` terminal:
   ```bash
   npm run dev
   ```
   *Expected output: Application running at https://localhost:5173*

3. **Access the App**
   Open your browser and navigate to `https://localhost:5173`.
