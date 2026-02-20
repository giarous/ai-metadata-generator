# AI Metadata Generator

![React](https://img.shields.io/badge/React-19.2-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-6.2-purple?logo=vite)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css)
![License](https://img.shields.io/badge/License-MIT-green)

A privacy-first, purely client-side React application that leverages
state-of-the-art Vision AI models to automatically generate
SEO-optimized metadata (titles, descriptions, and keywords) for bulk
digital assets and stock photography.

This tool solves the tedious process of manual image tagging for
platforms like Adobe Stock, Canva, Freepik, and iStock by utilizing
multi-model AI generation entirely within the browser.

## ✨ Core Features

-   **Privacy-First Architecture:** Zero backend. Images are processed
    directly in the browser and sent securely to the respective AI
    provider's API. No assets are ever saved to a centralized server.
-   **Intelligent Multi-Model Fallback:** Supports Google Gemini, OpenAI
    GPT-4o, and xAI Grok. Features a resilient, automated queue system
    that falls back to secondary API keys or alternative providers if
    rate limits or network errors occur.
-   **Client-Side Image Optimization:** Automatically resizes and
    compresses high-resolution images using the HTML5 Canvas API before
    network transmission. This saves bandwidth, prevents browser
    crashes, and reduces API token usage without sacrificing AI vision
    accuracy.
-   **Batch Processing & Bulk Editing:** Users can upload, select, and
    process multiple files concurrently. Supports applying global or
    asset-specific themes, custom prompts, and keyword
    inclusion/exclusion rules.
-   **Multi-Platform CSV Export:** Dynamically formats and exports the
    generated metadata into the exact CSV structures required by major
    stock agencies.
-   **Persistent Local State:** Uses browser `localStorage` to securely
    save user preferences, custom prompts, and API keys across sessions.

## 🛠️ Tech Stack

-   **Frontend Framework:** React 19, TypeScript
-   **Build Tool:** Vite
-   **Styling:** Tailwind CSS (with seamless Dark/Light mode
    integration)
-   **State Management:** Custom React Hooks (`useMetadataProcessor`,
    `useSettings`)
-   **AI Integration:** `@google/genai` SDK, native `fetch` for
    OpenAI/Grok REST APIs
-   **Data Processing:** PapaParse (for robust CSV generation)

## 🧠 Engineering Highlights (Why this project stands out)

As a technical portfolio piece, this repository demonstrates proficiency
in several advanced software engineering concepts:

1.  **Robust Error Handling & API Resilience:** The `processQueue` logic
    in `hooks/useMetadataProcessor.ts` implements a dynamic priority
    queue. It iterates through configured providers and arrays of API
    keys, gracefully handling `429 Too Many Requests` or
    `401 Unauthorized` errors by instantly failing over to the next
    available resource.
2.  **Performance & Memory Optimization:** The `utils/fileUtils.ts`
    module implements asynchronous `FileReader` and Canvas APIs to
    downscale large image files client-side. This ensures the main UI
    thread remains unblocked during bulk uploads and significantly
    reduces the payload size sent over the network.
3.  **Clean Architecture & Separation of Concerns:** The codebase is
    strictly modularized. API interaction logic (`services/`), complex
    state and queue management (`hooks/`), and UI presentation
    (`components/`) are completely decoupled, making the app highly
    testable and maintainable.
4.  **Strict Typing:** Comprehensive TypeScript interfaces (`types.ts`)
    ensure predictable data flow between the processing queue, the
    settings drawer, and asynchronous API responses.

## 🚀 Getting Started

### Prerequisites

-   Node.js (v18 or higher recommended)
-   npm, yarn, or pnpm

### Installation

1.  Clone the repository:

    ``` bash
    git clone https://github.com/yourusername/your-new-repo-name.git
    cd your-new-repo-name
    ```

2.  Install dependencies:

    ``` bash
    npm install
    ```

3.  Configure Environment Variables (Optional): You can provide a
    default Gemini key for development. Create a `.env.local` file in
    the root directory:

        GEMINI_API_KEY=your_gemini_api_key_here

    Note: Users can also input their own API keys directly through the
    app's settings UI.

4.  Start the development server:

    ``` bash
    npm run dev
    ```

Open your browser and navigate to http://localhost:3000.

## 📁 Project Structure

    ├── src/
    │   ├── components/       # Reusable UI components (UploadZone, SettingsDrawer, ImageCard)
    │   ├── hooks/            # Custom React hooks orchestrating business logic and state
    │   ├── services/         # Isolated API integration layers (Gemini, OpenAI, Grok)
    │   ├── utils/            # Helper functions (client-side image resizing, base64 formatting)
    │   ├── App.tsx           # Main application layout and component composition
    │   ├── index.tsx         # Application entry point
    │   └── types.ts          # Global TypeScript interfaces and enums
    ├── .gitignore
    ├── package.json
    ├── tailwind.config.js    # Tailwind theme and dark mode configuration
    ├── tsconfig.json         # Strict TypeScript compiler options
    └── vite.config.ts        # Vite build and environment configuration

## 💡 Usage Flow

1.  **Configure API Keys:** Open the Settings Drawer on the right and
    input at least one API key (Gemini, OpenAI, or Grok).
2.  **Upload Assets:** Drag and drop images into the upload zone.
3.  **Adjust Parameters:** Set your desired title length, keyword count,
    target theme, or custom AI instructions.
4.  **Process:** Click "Generate Metadata". The app will optimize the
    images and stream them to the AI provider.
5.  **Review & Edit:** Review the AI-generated results. You can manually
    add, edit, or delete specific keywords inline.
6.  **Export:** Select your target stock platforms (e.g., Adobe Stock,
    Canva) in the settings and click "Download CSV".

## 🗺️ Roadmap / Future Improvements

\[ \] Web Worker Integration: Move the Canvas image resizing logic to a
Web Worker to ensure zero UI stuttering during massive bulk uploads
(100+ images).

\[ \] IndexedDB Storage: Transition from localStorage to IndexedDB to
allow users to save their processed image histories and retrieve them in
future sessions.

\[ \] Exif Data Injection: Add functionality to write the generated
metadata directly into the image file's EXIF/IPTC headers using an
in-browser binary parser.

## 🔒 Security & Privacy Notice

This is a strictly client-side application. Any API keys entered into
the UI are stored exclusively in your browser's local storage. Your
images and keys are never transmitted to the application's host
server---they are sent securely and directly to the AI APIs via standard
HTTPS requests.

## 📝 License

This project is licensed under the MIT License - see the LICENSE file
for details.
