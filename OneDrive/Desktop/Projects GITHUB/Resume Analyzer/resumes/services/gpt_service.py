import json
import os
from openai import OpenAI, APIError, APIConnectionError


def analyze_resume(extracted_text: str, job_description: str = None) -> dict:
    """
    Analyze resume using GPT-4o and return structured analysis.
    
    Args:
        extracted_text (str): Extracted text from resume
        job_description (str, optional): Job description for role-specific analysis
        
    Returns:
        dict: Analysis result with ats_score, summary, strengths, weaknesses, etc.
        
    Raises:
        ValueError: If API call fails or response is invalid JSON
    """
    api_key = os.getenv('OPENAI_API_KEY')
    if not api_key:
        raise ValueError("OPENAI_API_KEY environment variable not set")
    
    client = OpenAI(api_key=api_key)
    
    system_prompt = (
        "You are an expert ATS (Applicant Tracking System) and resume reviewer. "
        "Analyze the provided resume and return ONLY a valid JSON object with no extra text, "
        "no markdown, no code fences."
    )
    
    user_message = f"""Analyze this resume:

{extracted_text}"""
    
    if job_description:
        user_message += f"""

Also compare this resume against the following job description for ATS compatibility:

{job_description}"""
    
    try:
        response = client.chat.completions.create(
            model='gpt-4o',
            messages=[
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': user_message}
            ],
            temperature=0.7,
            max_tokens=2000
        )
        
        response_text = response.choices[0].message.content.strip()
        
        # Remove markdown code fences if present
        if response_text.startswith('```json'):
            response_text = response_text[7:]
        if response_text.startswith('```'):
            response_text = response_text[3:]
        if response_text.endswith('```'):
            response_text = response_text[:-3]
        
        response_text = response_text.strip()
        
        analysis_result = json.loads(response_text)
        
        # Validate required fields
        required_fields = ['ats_score', 'summary', 'strengths', 'weaknesses', 
                          'missing_keywords', 'suggestions', 'section_scores']
        for field in required_fields:
            if field not in analysis_result:
                raise ValueError(f"Missing required field in response: {field}")
        
        # Ensure ats_score is integer between 0-100
        if not isinstance(analysis_result['ats_score'], int):
            analysis_result['ats_score'] = int(analysis_result['ats_score'])
        analysis_result['ats_score'] = max(0, min(100, analysis_result['ats_score']))
        
        return analysis_result
        
    except json.JSONDecodeError as e:
        raise ValueError(f"Failed to parse GPT response as JSON: {str(e)}")
    except (APIError, APIConnectionError) as e:
        raise ValueError(f"OpenAI API error: {str(e)}")
    except Exception as e:
        raise ValueError(f"Error analyzing resume: {str(e)}")
