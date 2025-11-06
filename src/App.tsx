import { Authenticated, Unauthenticated, useAction, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster, toast } from "sonner";
import { useState } from "react";

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 px-6 py-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold text-slate-800">Blog Idea Generator</h1>
          <Authenticated>
            <SignOutButton />
          </Authenticated>
        </div>
      </header>
      
      <main className="max-w-4xl mx-auto px-6 py-12">
        <Content />
      </main>
      
      <Toaster position="top-center" />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-bold text-slate-800 mb-4">
          Generate Fresh Blog Ideas
        </h2>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          Stuck on what to write about? Enter a topic, keyword, or general idea below, 
          and our AI will generate engaging blog post ideas tailored for your audience.
        </p>
      </div>

      <Authenticated>
        <BlogIdeaGenerator />
        <RecentIdeas />
      </Authenticated>

      <Unauthenticated>
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
            <div className="text-center mb-6">
              <h3 className="text-xl font-semibold text-slate-800 mb-2">
                Sign in to get started
              </h3>
              <p className="text-slate-600">
                Create an account to generate and save your blog ideas
              </p>
            </div>
            <SignInForm />
          </div>
        </div>
      </Unauthenticated>
    </div>
  );
}

function BlogIdeaGenerator() {
  const [prompt, setPrompt] = useState("");
  const [generatedIdeas, setGeneratedIdeas] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const generateIdeas = useAction(api.blogIdeas.generateBlogIdeas);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a topic or idea first");
      return;
    }

    setIsLoading(true);
    try {
      const ideas = await generateIdeas({ prompt: prompt.trim() });
      setGeneratedIdeas(ideas);
      toast.success("Blog ideas generated successfully!");
    } catch (error) {
      toast.error("Failed to generate ideas. Please try again.");
      console.error("Error generating ideas:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
      <div className="space-y-6">
        <div>
          <label htmlFor="prompt" className="block text-sm font-medium text-slate-700 mb-3">
            What would you like to write about?
          </label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="e.g., sustainable living, productivity tips, cooking for beginners, travel photography..."
            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors resize-none"
            rows={3}
            disabled={isLoading}
          />
        </div>

        <button
          onClick={handleGenerate}
          disabled={isLoading || !prompt.trim()}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Generating Ideas...
            </>
          ) : (
            "Generate Ideas"
          )}
        </button>
      </div>

      {generatedIdeas.length > 0 && (
        <div className="mt-8 pt-8 border-t border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">
            Generated Blog Ideas
          </h3>
          <div className="space-y-3">
            {generatedIdeas.map((idea, index) => (
              <div
                key={index}
                className="bg-slate-50 border border-slate-200 rounded-lg p-4 hover:bg-slate-100 transition-colors"
              >
                <p className="text-slate-800 leading-relaxed">{idea}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RecentIdeas() {
  const recentIdeas = useQuery(api.blogIdeas.getRecentIdeas);

  if (!recentIdeas || recentIdeas.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
      <h3 className="text-lg font-semibold text-slate-800 mb-6">
        Recent Ideas
      </h3>
      <div className="space-y-6">
        {recentIdeas.map((session) => (
          <div key={session._id} className="border-l-4 border-blue-200 pl-4">
            <p className="text-sm text-slate-600 mb-2">
              Topic: <span className="font-medium">{session.prompt}</span>
            </p>
            <div className="space-y-2">
              {session.generatedIdeas.map((idea, index) => (
                <p key={index} className="text-slate-700 text-sm bg-slate-50 rounded p-2">
                  {idea}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
