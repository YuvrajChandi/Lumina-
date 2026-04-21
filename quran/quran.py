import csv
import os
import ast
import re
import json

def generate_keywords_from_translation(translation):
    """Generate keywords from English translation"""
    # Clean the translation text
    text = translation.lower()
    
    # Remove footnote numbers and extra text after periods
    text = re.sub(r'\d+', '', text)  # Remove numbers
    text = re.sub(r'[^\w\s]', ' ', text)  # Remove punctuation
    
    # Common words to exclude
    common_words = {
        'the', 'of', 'and', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 
        'is', 'are', 'be', 'you', 'that', 'which', 'who', 'may', 'will', 'shall',
        'do', 'does', 'have', 'has', 'had', 'we', 'they', 'them', 'he', 'she', 'it',
        'his', 'her', 'their', 'our', 'your', 'this', 'these', 'those', 'from',
        'but', 'not', 'or', 'as', 'all', 'any', 'can', 'such', 'one', 'upon',
        'only', 'also', 'than', 'when', 'where', 'how', 'why', 'what', 'more'
    }
    
    # Islamic/spiritual terms to prioritize
    islamic_terms = {
        'allah', 'god', 'lord', 'prayer', 'worship', 'faith', 'belief', 'mercy',
        'forgiveness', 'guidance', 'blessing', 'paradise', 'paradise', 'righteous',
        'sin', 'repent', 'grateful', 'patience', 'trust', 'hope', 'fear', 'love',
        'peace', 'justice', 'charity', 'poor', 'orphan', 'help', 'protection',
        'reward', 'punishment', 'judgment', 'heart', 'soul', 'spirit', 'path',
        'straight', 'astray', 'truth', 'falsehood', 'wisdom', 'knowledge'
    }
    
    # Extract words
    words = text.split()
    keywords = []
    
    # First, add Islamic terms found in the text
    for word in words:
        if word in islamic_terms and word not in keywords:
            keywords.append(word)
    
    # Then add other meaningful words
    for word in words:
        if (len(word) > 3 and 
            word not in common_words and 
            word not in islamic_terms and 
            word not in keywords):
            keywords.append(word)
    
    # Limit to 7 keywords
    return keywords[:7]

def parse_verse_string(verse_str):
    """Parse the verse string which looks like a dictionary"""
    try:
        # Replace single quotes with double quotes for proper JSON parsing
        verse_str = verse_str.replace("'", '"')
        verse_data = json.loads(verse_str)
        return verse_data
    except:
        try:
            # Fallback to ast.literal_eval
            return ast.literal_eval(verse_str.replace('"', "'"))
        except:
            print(f"Error parsing verse: {verse_str[:100]}...")
            return None

def convert_quran_csvs_to_typescript():
    """Convert all Quran CSV files to TypeScript format"""
    
    resources = []
    
    # Process CSV files from 1.csv to 114.csv
    for surah_num in range(1, 115):
        csv_file = f"{surah_num}.csv"
        
        if not os.path.exists(csv_file):
            print(f"Warning: {csv_file} not found")
            continue
            
        print(f"Processing {csv_file}...")
        
        try:
            with open(csv_file, 'r', encoding='utf-8') as file:
                csv_reader = csv.DictReader(file)
                
                for row in csv_reader:
                    # Parse the verses column
                    verse_data = parse_verse_string(row['verses'])
                    
                    if verse_data is None:
                        continue
                    
                    # Extract verse number from the id (e.g., 1.1 -> verse 1)
                    verse_id = verse_data.get('id', '')
                    try:
                        verse_num = int(str(verse_id).split('.')[0])
                    except:
                        verse_num = len(resources) + 1  # Fallback
                    
                    # Create resource ID
                    resource_id = f"quran-{surah_num}-{verse_num}"
                    
                    # Create reference
                    surah_name = row['surah_name'].replace('AL-', 'Al-')
                    reference = f"Surah {surah_name} {surah_num}:{verse_num}"
                    
                    # Get translation (clean it up)
                    translation = verse_data.get('translation_eng', '').strip()
                    # Remove footnote references and extra explanations
                    translation = re.sub(r'\d+[^\s]*', '', translation)  # Remove footnote numbers
                    translation = re.sub(r'\s+', ' ', translation).strip()  # Clean whitespace
                    
                    # Get Arabic text
                    arabic_text = verse_data.get('content', '').strip()
                    
                    # Generate keywords
                    keywords = generate_keywords_from_translation(translation)
                    
                    # Add theme-based keywords based on content
                    if any(word in translation.lower() for word in ['hardship', 'difficulty', 'trial']):
                        keywords.extend(['hardship', 'difficulty', 'trial'])
                    if any(word in translation.lower() for word in ['mercy', 'merciful', 'compassion']):
                        keywords.extend(['mercy', 'compassion'])
                    if any(word in translation.lower() for word in ['forgive', 'forgiveness']):
                        keywords.extend(['forgiveness'])
                    if any(word in translation.lower() for word in ['patience', 'patient']):
                        keywords.extend(['patience'])
                    
                    # Remove duplicates and limit
                    keywords = list(dict.fromkeys(keywords))[:7]
                    
                    # Create resource object
                    resource = {
                        'id': resource_id,
                        'type': 'ResourceType.QURAN',
                        'reference': reference,
                        'text': translation,
                        'arabicText': arabic_text,
                        'keywords': keywords
                    }
                    
                    resources.append(resource)
                    
        except Exception as e:
            print(f"Error processing {csv_file}: {e}")
            continue
    
    print(f"Total verses processed: {len(resources)}")
    
    # Generate TypeScript file
    generate_typescript_output(resources, 'quran_data.ts')

def generate_typescript_output(resources, output_file):
    """Generate TypeScript file with the converted data"""
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write("import { IslamicResource, ResourceType } from '../types';\n\n")
        f.write("// Converted Quran dataset\n")
        f.write(f"// Total verses: {len(resources)}\n\n")
        f.write("export const KNOWLEDGE_BASE: IslamicResource[] = [\n")
        
        for i, resource in enumerate(resources):
            f.write("  {\n")
            f.write(f"    id: '{resource['id']}',\n")
            f.write(f"    type: {resource['type']},\n")
            f.write(f"    reference: '{resource['reference']}',\n")
            
            # Escape backticks and handle multiline text
            text = resource['text'].replace('`', '\\`').replace('\n', ' ')
            f.write(f"    text: '{text}',\n")
            
            arabic_text = resource['arabicText'].replace('`', '\\`')
            f.write(f"    arabicText: '{arabic_text}',\n")
            
            f.write(f"    keywords: {json.dumps(resource['keywords'])}\n")
            f.write("  }")
            
            if i < len(resources) - 1:
                f.write(",\n")
            else:
                f.write("\n")
        
        f.write("];\n\n")
        f.write("export const getRandomInspiration = (): IslamicResource => {\n")
        f.write("  return KNOWLEDGE_BASE[Math.floor(Math.random() * KNOWLEDGE_BASE.length)];\n")
        f.write("};\n")

# Main execution
if __name__ == "__main__":
    print("Starting Quran CSV to TypeScript conversion...")
    
    # Check if we're in the right directory
    if not os.path.exists('1.csv'):
        print("Error: 1.csv not found. Make sure you're in the 'Change' directory with the CSV files.")
    else:
        try:
            convert_quran_csvs_to_typescript()
            print("Conversion completed successfully!")
            print("Output file: quran_data.ts")
        except Exception as e:
            print(f"Error during conversion: {e}")