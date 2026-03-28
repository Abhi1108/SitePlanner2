"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useProjectStore } from "@/stores/projectStore";
import { motion } from "framer-motion";

export default function CreateProjectPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const createProject = useProjectStore((s) => s.createProject);
  const router = useRouter();

  const scrollToMain = () => {
    const container = document.getElementById("main-scroll-container");
    const mainContent = document.getElementById("main-content");
    if (container && mainContent) {
      container.scrollTo({ top: mainContent.offsetTop, behavior: "smooth" });
    }
  };

  const handleCreate = () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const project = createProject(name, description || undefined);
      router.push(`/projects/${project.id}`);
    } catch (error) {
      console.error("Failed to create project:", error);
      setCreating(false);
    }
  };

  return (
    <section
      className="flex flex-col items-center text-center"
      style={{
        background: "linear-gradient(to bottom, #dcdcdc 0%, #ffffff 100%)",
        padding: "100px 20px",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{
          fontSize: "clamp(36px, 5vw, 64px)",
          fontWeight: 800,
          color: "#000",
          lineHeight: 1.1,
          marginBottom: "30px",
          letterSpacing: "-1px",
        }}
      >
        Generate sitemaps <br /> and wireframes with AI
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        style={{
          fontSize: "18px",
          color: "#444",
          maxWidth: "650px",
          marginBottom: "50px",
          lineHeight: 1.5,
        }}
      >
        Go from concept to wireframes in record time with AI Site Planner,
        <br className="hidden md:block" />
        ready for client review, feedback, and fast revisions.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="flex flex-col gap-5 w-full"
        style={{ maxWidth: "700px" }}
      >
        {/* Business Name input */}
        <div
          className="flex items-center"
          style={{
            background: "#fff",
            padding: "8px 8px 8px 25px",
            borderRadius: "24px",
            boxShadow:
              "0px 4px 57.6px 0px rgba(30, 44, 255, 0.19), 0px 0px 1px 0px rgba(0, 0, 0, 0.60)",
          }}
        >
          <input
            type="text"
            placeholder="Business Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            onClick={scrollToMain}
            autoFocus
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              fontSize: "16px",
              color: "#000",
              lineHeight: "36px",
              background: "transparent",
            }}
          />
        </div>

        {/* Description input with submit button */}
        <div
          className="flex items-start relative"
          style={{
            background: "#fff",
            padding: "8px 8px 8px 25px",
            borderRadius: "24px",
            boxShadow:
              "0px 4px 57.6px 0px rgba(30, 44, 255, 0.19), 0px 0px 1px 0px rgba(0, 0, 0, 0.60)",
          }}
        >
          <textarea
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onClick={scrollToMain}
            rows={4}
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              fontSize: "16px",
              color: "#000",
              background: "transparent",
              resize: "none",
              paddingTop: "8px",
            }}
          />
          <button
            onClick={handleCreate}
            disabled={!name.trim() || creating}
            style={{
              position: "absolute",
              right: "5px",
              bottom: "5px",
              borderRadius: "100%",
              background: "#212cff",
              fontSize: "24px",
              height: "45px",
              width: "45px",
              display: "inline-flex",
              justifyContent: "center",
              alignItems: "center",
              padding: 0,
              border: "none",
              cursor: !name.trim() || creating ? "not-allowed" : "pointer",
              color: "#fff",
              opacity: !name.trim() || creating ? 0.4 : 1,
              transition: "all 0.3s ease-in-out",
            }}
          >
            ↑
          </button>
        </div>
      </motion.div>
    </section>
  );
}
