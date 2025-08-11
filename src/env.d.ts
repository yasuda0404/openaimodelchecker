declare global {
  namespace NodeJS {
    interface ProcessEnv {
      OPENAI_API_KEY?: string;
      OPENAI_BASE_URL?: string;
    }
  }

  // DefinePlugin replaces process.env at build time; this type keeps TS happy.
  const process: {
    env: {
      OPENAI_API_KEY?: string;
      OPENAI_BASE_URL?: string;
    };
  };
}
export {};