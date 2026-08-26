import sqlite3

def fix_db():
    conn = sqlite3.connect('knowledge_assistant.db')
    cursor = conn.cursor()
    
    # Update 'completed' and 'COMPLETED' to 'ready'
    cursor.execute("UPDATE documents SET status = 'ready' WHERE status IN ('completed', 'COMPLETED')")
    
    # Ensure others are lowercase
    cursor.execute("UPDATE documents SET status = 'pending' WHERE status = 'PENDING'")
    cursor.execute("UPDATE documents SET status = 'processing' WHERE status = 'PROCESSING'")
    cursor.execute("UPDATE documents SET status = 'failed' WHERE status = 'FAILED'")
    
    conn.commit()
    conn.close()
    print("Database fixed successfully! You can refresh the browser now.")

if __name__ == "__main__":
    fix_db()
