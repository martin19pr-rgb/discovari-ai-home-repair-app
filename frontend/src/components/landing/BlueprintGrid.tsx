import { motion } from "framer-motion";

const BlueprintGrid = () => {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Base grid pattern */}
      <div 
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(to right, hsl(var(--primary)) 1px, transparent 1px),
            linear-gradient(to bottom, hsl(var(--primary)) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />
      
      {/* Larger grid overlay */}
      <div 
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: `
            linear-gradient(to right, hsl(var(--primary)) 1px, transparent 1px),
            linear-gradient(to bottom, hsl(var(--primary)) 1px, transparent 1px)
          `,
          backgroundSize: "200px 200px",
        }}
      />

      {/* Animated scan line */}
      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: "200%" }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "linear",
          repeatDelay: 2,
        }}
        className="absolute inset-y-0 w-[200px] bg-gradient-to-r from-transparent via-primary/10 to-transparent"
      />

      {/* Blueprint corner decorations */}
      <svg className="absolute left-8 top-8 h-16 w-16 text-primary/20" viewBox="0 0 64 64">
        <path
          d="M0 16 L0 0 L16 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="0" cy="0" r="3" fill="currentColor" />
      </svg>
      
      <svg className="absolute right-8 top-8 h-16 w-16 text-primary/20" viewBox="0 0 64 64">
        <path
          d="M64 16 L64 0 L48 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="64" cy="0" r="3" fill="currentColor" />
      </svg>
      
      <svg className="absolute bottom-8 left-8 h-16 w-16 text-primary/20" viewBox="0 0 64 64">
        <path
          d="M0 48 L0 64 L16 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="0" cy="64" r="3" fill="currentColor" />
      </svg>
      
      <svg className="absolute bottom-8 right-8 h-16 w-16 text-primary/20" viewBox="0 0 64 64">
        <path
          d="M64 48 L64 64 L48 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="64" cy="64" r="3" fill="currentColor" />
      </svg>

      {/* Technical annotations */}
      <div className="absolute left-8 top-1/3 text-[10px] font-mono uppercase tracking-widest text-primary/20">
        <div>SCALE: 1:100</div>
        <div>REV: A.01</div>
      </div>
      
      <div className="absolute bottom-1/3 right-8 text-right text-[10px] font-mono uppercase tracking-widest text-primary/20">
        <div>DISCOVARI AI</div>
        <div>HOME REPAIR SYS</div>
      </div>
    </div>
  );
};

export default BlueprintGrid;
