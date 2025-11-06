import { v } from "convex/values";
import { action, internalMutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

export const generateBlogIdeas = action({
  args: {
    prompt: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    
    const completion = await openai.chat.completions.create({
      model: "gpt-4.1-nano",
      messages: [
        {
          role: "system",
          content: "You are a creative content strategist helping bloggers generate engaging blog post ideas. Generate 3-5 specific, actionable blog post titles based on the user's input. Make them catchy, SEO-friendly, and valuable to readers. Format your response as a simple list with each idea on a new line, starting with a dash (-)."
        },
        {
          role: "user",
          content: `Generate blog post ideas related to: ${args.prompt}`
        }
      ],
      max_tokens: 300,
      temperature: 0.8,
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("Failed to generate blog ideas");
    }

    // Parse the response into individual ideas
    const ideas = response
      .split('\n')
      .filter(line => line.trim().startsWith('-'))
      .map(line => line.replace(/^-\s*/, '').trim())
      .filter(idea => idea.length > 0);

    // Save to database
    await ctx.runMutation(internal.blogIdeas.saveBlogIdeas, {
      userId: userId || undefined,
      prompt: args.prompt,
      generatedIdeas: ideas,
    });

    return ideas;
  },
});

export const saveBlogIdeas = internalMutation({
  args: {
    userId: v.optional(v.id("users")),
    prompt: v.string(),
    generatedIdeas: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("blogIdeas", {
      userId: args.userId,
      prompt: args.prompt,
      generatedIdeas: args.generatedIdeas,
    });
  },
});

export const getRecentIdeas = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    
    if (!userId) {
      return [];
    }

    return await ctx.db
      .query("blogIdeas")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(5);
  },
});
