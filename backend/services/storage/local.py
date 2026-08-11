import os
import uuid
import shutil
from fastapi import UploadFile, HTTPException

MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024 # 50 MB
ALLOWED_MIME_TYPES = ["application/pdf"]
ALLOWED_EXTENSIONS = [".pdf"]
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads")

# Ensure upload directory exists
os.makedirs(UPLOAD_DIR, exist_ok=True)

class LocalStorageService:
    @staticmethod
    async def save_file(file: UploadFile) -> dict:
        """
        Saves an uploaded file to the local disk safely.
        Validates file type and size.
        Generates a safe UUID filename to prevent path traversal.
        """
        # Validate extension
        ext = os.path.splitext(file.filename)[1].lower() if file.filename else ""
        if ext not in ALLOWED_EXTENSIONS or file.content_type not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=400, 
                detail="Invalid file type. Only PDF files are allowed."
            )

        # Validate PDF signature
        header = await file.read(5)
        if not header.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=400,
                detail="Invalid file content. Not a valid PDF."
            )
        await file.seek(0)

        # Generate a safe, unique filename
        safe_filename = f"{uuid.uuid4()}{ext}"
        file_path = os.path.join(UPLOAD_DIR, safe_filename)

        # Validate size while streaming to disk
        file_size = 0
        try:
            with open(file_path, "wb") as buffer:
                while chunk := await file.read(1024 * 1024):  # Read in 1MB chunks
                    file_size += len(chunk)
                    if file_size > MAX_FILE_SIZE_BYTES:
                        raise HTTPException(
                            status_code=413, 
                            detail="File size exceeds the 50MB limit."
                        )
                    buffer.write(chunk)
        except HTTPException:
            # Clean up partial file if size limit exceeded
            if os.path.exists(file_path):
                os.remove(file_path)
            raise
        except Exception as e:
            # Clean up on any other write error
            if os.path.exists(file_path):
                os.remove(file_path)
            raise HTTPException(status_code=500, detail="Failed to save file.")
        finally:
            await file.seek(0) # Reset file pointer for any downstream processors

        return {
            "original_filename": file.filename,
            "filename": safe_filename,
            "file_path": os.path.abspath(file_path)
        }

    @staticmethod
    def delete_file(file_path: str) -> bool:
        """
        Deletes a file from the local disk safely.
        Returns True if deleted, False if the file didn't exist.
        """
        # Security check: Ensure file_path is within UPLOAD_DIR
        abs_upload_dir = os.path.abspath(UPLOAD_DIR)
        abs_file_path = os.path.abspath(file_path)
        
        if not abs_file_path.startswith(abs_upload_dir):
            raise HTTPException(
                status_code=400,
                detail="Invalid file path."
            )
            
        if os.path.exists(abs_file_path):
            try:
                os.remove(abs_file_path)
                return True
            except OSError as e:
                raise HTTPException(
                    status_code=500, 
                    detail=f"Failed to delete file from disk: {str(e)}"
                )
        return False
