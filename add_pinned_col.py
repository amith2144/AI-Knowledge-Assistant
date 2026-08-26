import sqlite3

def add_column():
    conn = sqlite3.connect('knowledge_assistant.db')
    cursor = conn.cursor()
    try:
        cursor.execute("ALTER TABLE documents ADD COLUMN is_pinned BOOLEAN DEFAULT 0 NOT NULL")
        conn.commit()
        print("Successfully added is_pinned column!")
    except Exception as e:
        print("Column may already exist or error occurred:", e)
    finally:
        conn.close()

if __name__ == "__main__":
    add_column()
