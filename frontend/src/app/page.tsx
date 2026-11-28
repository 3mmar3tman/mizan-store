
"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [apiStatus, setApiStatus] = useState("Checking...");

  useEffect(() => {
    const checkAPI = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/health`
        );

        const data = await response.json();

        setApiStatus(data.message);
      } catch (error) {
        setApiStatus("Backend connection failed");
      }
    };

    checkAPI();
  }, []);

  return (
    <main className="min-h-screen bg-[#F7F3EB] flex flex-col items-center justify-center p-8">
      <h1 className="text-5xl font-bold text-[#35251F]">
        MIZAN
      </h1>

      <p className="mt-3 text-[#8A9A5B] text-xl">
        Specialty Coffee & Matcha
      </p>

      <div className="mt-8 rounded-xl bg-white p-6 shadow-md">
        <h2 className="font-semibold text-[#35251F]">
          Backend Status
        </h2>

        <p className="mt-2 text-gray-600">
          {apiStatus}
        </p>
      </div>
    </main>
  );
}