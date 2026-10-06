export type Conversation = {
  id: string;
  title: string;
  is_archived: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  role: "user" | "model";
  content: string;
  created_at: string;
};

export type Memory = {
  id: string;
  content: string;
  category: string;
  importance: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};
