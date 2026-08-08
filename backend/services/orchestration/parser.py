import re
from typing import Dict, Any
from .prompt_builder import Prompt

def parse_llm_response(response_text: str, prompt: Prompt) -> Dict[str, Any]:
    """
    Parses the raw LLM response to extract inline citations (e.g., [1], [2]) 
    and maps them to the structured context blocks provided in the original Prompt.
    
    Returns a dictionary containing the raw answer and the filtered list of citations used.
    """
    if not response_text:
        return {
            "answer": "",
            "citations": []
        }
        
    # Find all unique numbers inside brackets, e.g., [1], [2]
    # We use a set to avoid duplicates if the model cites the same source twice
    used_indexes = set(re.findall(r"\[(\d+)\]", response_text))
    
    # Convert extracted string digits to integers
    used_indexes_int = {int(idx) for idx in used_indexes}
    
    # Filter the prompt.citations array to only include the ones actually used
    used_citations = []
    for citation in prompt.citations:
        if citation.get("citation_index") in used_indexes_int:
            used_citations.append(citation)
            
    return {
        "answer": response_text.strip(),
        "citations": used_citations
    }
