import { openDB, DBSchema, IDBPDatabase } from "idb";

// TypeScript interfaces
export interface Item {
  id: string;
  source: "assignments" | "tests";
  course_code?: string | null;
  title: string;
  url?: string | null;
  due_at?: string | null; // ISO date string
  posted_at?: string | null; // ISO date string
  status: "open" | "submitted" | "closed";
  fingerprint: string;
}

export interface MetaData {
  key: string;
  value: any;
}

export interface UserPreferences {
  alertTimes: {
    alert24h: boolean;
    alert1h: boolean;
  };
  theme: "light" | "dark" | "system";
  defaultView: "cards" | "list" | "calendar" | "kanban";
}

// Database schema
interface DueSoonDB extends DBSchema {
  items: {
    key: string;
    value: Item;
    indexes: {
      "by-source": string;
      "by-course": string;
      "by-due-date": string;
      "by-fingerprint": string;
    };
  };
  meta: {
    key: string;
    value: MetaData;
  };
}

class Database {
  private db: IDBPDatabase<DueSoonDB> | null = null;
  private readonly DB_NAME = "duesoon";
  private readonly DB_VERSION = 1;

  async init(): Promise<void> {
    if (this.db) return;

    this.db = await openDB<DueSoonDB>(this.DB_NAME, this.DB_VERSION, {
      upgrade(db) {
        // Items store
        const itemsStore = db.createObjectStore("items", {
          keyPath: "id",
        });

        itemsStore.createIndex("by-source", "source");
        itemsStore.createIndex("by-course", "course_code");
        itemsStore.createIndex("by-due-date", "due_at");
        itemsStore.createIndex("by-fingerprint", "fingerprint");

        // Meta store for settings and sync timestamps
        db.createObjectStore("meta", {
          keyPath: "key",
        });
      },
    });

    // Set default preferences if not exist
    const prefs = await this.getPreferences();
    if (!prefs) {
      await this.setPreferences({
        alertTimes: { alert24h: true, alert1h: true },
        theme: "system",
        defaultView: "kanban",
      });
    }
  }

  // Items operations
  async getAllItems(): Promise<Item[]> {
    await this.init();
    return this.db!.getAll("items");
  }

  async getItemsBySource(source: "assignments" | "tests"): Promise<Item[]> {
    await this.init();
    return this.db!.getAllFromIndex("items", "by-source", source);
  }

  async getItemsByCourse(courseCode: string): Promise<Item[]> {
    await this.init();
    return this.db!.getAllFromIndex("items", "by-course", courseCode);
  }

  async getUrgentItems(hoursAhead: number = 24): Promise<Item[]> {
    const items = await this.getAllItems();
    const now = new Date();
    const cutoff = new Date(now.getTime() + hoursAhead * 60 * 60 * 1000);

    return items.filter((item) => {
      if (!item.due_at) return false;
      const dueDate = new Date(item.due_at);
      return dueDate > now && dueDate <= cutoff;
    });
  }

  async getOverdueItems(): Promise<Item[]> {
    const items = await this.getAllItems();
    const now = new Date();

    return items.filter((item) => {
      if (!item.due_at) return false;
      return new Date(item.due_at) < now;
    });
  }

  async saveItem(item: Item): Promise<void> {
    await this.init();
    await this.db!.put("items", item);
  }

  async saveItems(items: Item[]): Promise<void> {
    await this.init();
    const tx = this.db!.transaction("items", "readwrite");

    await Promise.all([...items.map((item) => tx.store.put(item)), tx.done]);
  }

  async deleteItem(id: string): Promise<void> {
    await this.init();
    await this.db!.delete("items", id);
  }

  async clearAllItems(): Promise<void> {
    await this.init();
    await this.db!.clear("items");
  }

  // Sync items with server data (merge strategy)
  async syncItems(serverItems: Item[]): Promise<{
    added: number;
    updated: number;
    removed: number;
  }> {
    await this.init();

    const localItems = await this.getAllItems();
    const localMap = new Map(
      localItems.map((item) => [item.fingerprint, item])
    );
    const serverMap = new Map(
      serverItems.map((item) => [item.fingerprint, item])
    );

    let added = 0;
    let updated = 0;
    let removed = 0;

    const tx = this.db!.transaction("items", "readwrite");

    // Add/update items from server
    for (const serverItem of serverItems) {
      const localItem = localMap.get(serverItem.fingerprint);

      if (!localItem) {
        // New item
        await tx.store.put(serverItem);
        added++;
      } else if (
        localItem.due_at !== serverItem.due_at ||
        localItem.status !== serverItem.status ||
        localItem.title !== serverItem.title
      ) {
        // Item changed
        await tx.store.put(serverItem);
        updated++;
      }
    }

    // Remove items no longer on server
    for (const localItem of localItems) {
      if (!serverMap.has(localItem.fingerprint)) {
        await tx.store.delete(localItem.id);
        removed++;
      }
    }

    await tx.done;

    console.log(`Sync complete: +${added} ~${updated} -${removed}`);

    return { added, updated, removed };
  }

  // Meta operations
  async getMeta(key: string): Promise<any> {
    await this.init();
    const result = await this.db!.get("meta", key);
    return result?.value;
  }

  async setMeta(key: string, value: any): Promise<void> {
    await this.init();
    await this.db!.put("meta", { key, value });
  }

  // Sync timestamp management
  async getLastSyncTime(): Promise<string | null> {
    return await this.getMeta("lastSyncISO");
  }

  async setLastSyncTime(timestamp: string): Promise<void> {
    await this.setMeta("lastSyncISO", timestamp);
  }

  // User preferences
  async getPreferences(): Promise<UserPreferences | null> {
    return await this.getMeta("preferences");
  }

  async setPreferences(prefs: UserPreferences): Promise<void> {
    await this.setMeta("preferences", prefs);
  }

  // Statistics
  async getStats(): Promise<{
    totalItems: number;
    assignments: number;
    tests: number;
    urgent: number;
    overdue: number;
    courses: string[];
  }> {
    const items = await this.getAllItems();
    const urgent = await this.getUrgentItems();
    const overdue = await this.getOverdueItems();

    const courses = [
      ...new Set(items.map((item) => item.course_code).filter(Boolean)),
    ] as string[];

    return {
      totalItems: items.length,
      assignments: items.filter((item) => item.source === "assignments").length,
      tests: items.filter((item) => item.source === "tests").length,
      urgent: urgent.length,
      overdue: overdue.length,
      courses,
    };
  }

  // Utility: Get items by time ranges
  async getItemsByTimeRange(start?: Date, end?: Date): Promise<Item[]> {
    const items = await this.getAllItems();

    return items.filter((item) => {
      if (!item.due_at) return false;

      const dueDate = new Date(item.due_at);

      if (start && dueDate < start) return false;
      if (end && dueDate > end) return false;

      return true;
    });
  }

  // Import/Export for CSV testing
  async exportToJSON(): Promise<string> {
    const items = await this.getAllItems();
    const prefs = await this.getPreferences();
    const lastSync = await this.getLastSyncTime();

    return JSON.stringify(
      {
        items,
        preferences: prefs,
        lastSync,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }

  async importFromJSON(jsonData: string): Promise<void> {
    const data = JSON.parse(jsonData);

    if (data.items) {
      await this.saveItems(data.items);
    }

    if (data.preferences) {
      await this.setPreferences(data.preferences);
    }

    if (data.lastSync) {
      await this.setLastSyncTime(data.lastSync);
    }
  }
}

// Export singleton instance
export const db = new Database();
