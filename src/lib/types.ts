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

export type HanaDocument = {
  id: string;
  name: string;
  category: string;
  mime_type: string;
  size_bytes: number | null;
  status: "uploaded" | "extracting" | "extracted" | "failed";
  created_at: string;
};

export type Schedule = {
  id: string;
  type: string;
  title: string;
  day_of_week: number | null;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  room: string | null;
  lecturer: string | null;
  notes: string | null;
};

export type Transaction = {
  id: string;
  source: string | null;
  merchant: string | null;
  amount: number;
  currency: string;
  category: string | null;
  occurred_at: string;
  snippet: string | null;
};
