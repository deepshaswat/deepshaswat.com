"use client";

import { useState, useEffect } from "react";
import { Loader2, CandlestickChart, Clapperboard, Star } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  featuredProjects,
  allProjects,
  type FeaturedProject,
} from "@repo/store";
import { Base } from "../posts/base-static";

const pageConfig = {
  tagline: "Work. Hobby. Open Source.",
  primaryColor: "cyan" as const,
  secondaryColor: "blue" as const,
};

const iconMap: Record<string, React.ReactNode> = {
  "chart-candlestick": <CandlestickChart className="size-8" />,
  clapperboard: <Clapperboard className="size-8" />,
  star: <Star className="size-8" />,
};

interface FeaturedProjectCardProps {
  project: FeaturedProject;
}

function FeaturedProjectCard({ project }: FeaturedProjectCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <a
      className="relative block"
      href={project.url}
      onMouseEnter={() => {
        setIsHovered(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
      rel="noopener noreferrer"
      target="_blank"
    >
      <AnimatePresence>
        {isHovered ? (
          <motion.span
            animate={{
              opacity: 1,
              transition: { duration: 0.15 },
            }}
            className="absolute inset-0 h-full w-full bg-neutral-200 dark:bg-slate-800/[0.8] block rounded-lg"
            exit={{
              opacity: 0,
              transition: { duration: 0.15, delay: 0.2 },
            }}
            initial={{ opacity: 0 }}
            layoutId="hoverBackground"
          />
        ) : null}
      </AnimatePresence>
      <div className="relative flex flex-col h-full p-6 transition-all duration-200">
        <div className="mb-4 text-neutral-400 transition-colors">
          {iconMap[project.icon]}
        </div>
        <h3 className="mb-2 text-lg font-semibold text-neutral-200">
          {project.name}
        </h3>
        <p className="mb-4 flex-grow text-sm text-neutral-400">
          {project.description}
        </p>
        {project.stats ? (
          <p className="text-xs font-medium tracking-wide text-neutral-500">
            {project.stats}
          </p>
        ) : null}
      </div>
    </a>
  );
}

export function Projects() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setTimeout(() => {
      setIsLoading(false);
    }, 1);
  }, []);

  function renderFeaturedProjects() {
    return (
      <div className="mb-16">
        <h2 className="mb-8 text-2xl font-bold text-primary">
          Featured Projects
        </h2>
        <div className="grid grid-cols-1 gap-0 md:grid-cols-2 lg:grid-cols-3">
          {featuredProjects.map((project) => (
            <FeaturedProjectCard key={project.name} project={project} />
          ))}
        </div>
      </div>
    );
  }

  function renderAllProjects() {
    return (
      <div>
        <h2 className="mb-8 text-2xl font-bold text-primary">All Projects</h2>
        {allProjects.map((yearGroup, index) => (
          <div className="mb-8" key={index}>
            <h3 className="mb-4 text-xl font-bold text-neutral-200">
              {yearGroup.year}
            </h3>
            <ul className="mb-8 list-disc">
              {yearGroup.projects.map((project, pIndex) => (
                <li className="ml-10" key={pIndex}>
                  {project.url ? (
                    <a
                      className="text-sm text-neutral-200 underline underline-offset-4 hover:text-neutral-300"
                      href={project.url}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {project.name}
                    </a>
                  ) : (
                    <span className="text-sm text-neutral-200">
                      {project.name}
                    </span>
                  )}
                  {project.description ? (
                    <>
                      <span className="text-neutral-400"> - </span>
                      <span className="text-sm text-neutral-400">
                        {project.description}
                      </span>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  return isLoading ? (
    <div className="mt-10 flex h-screen flex-row items-center justify-center">
      <Loader2 className="size-16 animate-spin" />
    </div>
  ) : (
    <Base
      description=""
      primaryColor={pageConfig.primaryColor}
      secondaryColor={pageConfig.secondaryColor}
      tagline={pageConfig.tagline}
      title="Projects // Shaswat Deep"
    >
      <p className="mb-12 mt-12 text-md font-thin text-neutral-400">
        I&apos;m obsessed with building products and{" "}
        <strong className="text-neutral-200">building in public</strong>. Here
        you can navigate to{" "}
        <strong className="text-neutral-200">73 different</strong> websites,
        apps, and libraries I built and worked on. Some projects are still
        active, others have been discontinued.
      </p>
      {renderFeaturedProjects()}
      {renderAllProjects()}
    </Base>
  );
}
