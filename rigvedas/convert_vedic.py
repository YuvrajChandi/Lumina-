import json
import re

def generate_keywords_from_translation(translation):
    """Generate basic keywords from translation - you may want to enhance this"""
    # Remove quotes and convert to lowercase
    text = translation.lower().strip('"')
    
    # Remove common words and extract meaningful terms
    common_words = {'the', 'of', 'and', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'is', 'are', 'be', 'you', 'that', 'which', 'who', 'may', 'will', 'shall'}
    
    # Extract words and filter
    words = re.findall(r'\b[a-zA-Z]+\b', text)
    keywords = [word for word in words if len(word) > 3 and word not in common_words]
    
    # Take first 7 unique keywords
    return list(dict.fromkeys(keywords))[:7]

def convert_vedic_to_resource_format(input_file, output_file):
    """Convert Vedic JSON to the desired TypeScript format"""
    
    print(f"Reading {input_file}...")
    with open(input_file, 'r', encoding='utf-8') as f:
        vedic_data = json.load(f)
    
    resources = []
    total_processed = 0
    
    for mandala_name, mandala_data in vedic_data.items():
        mandala_num = mandala_name.split()[-1]  # Extract number from "Mandala 1"
        print(f"Processing {mandala_name}...")
        
        for sukta_name, sukta_data in mandala_data.items():
            sukta_num = sukta_name.split()[-1]  # Extract number from "Sukta 1"
            
            for rik in sukta_data:
                rik_num = rik['rik_number']
                
                # Create unique ID
                resource_id = f"rigveda-{mandala_num}-{sukta_num}-{rik_num}"
                
                # Create reference
                reference = f"Rig Veda {mandala_num}.{sukta_num}.{rik_num}"
                
                # Get main text (Devanagari)
                main_text = rik['samhita']['devanagari']['text']
                
                # Get Sanskrit text (using sanskrit_wisdomlib if available)
                sanskrit_text = rik.get('sanskrit_wisdomlib', main_text)
                
                # Get translation
                translation = rik.get('translation', '')
                
                # Generate keywords
                keywords = generate_keywords_from_translation(translation)
                
                # Add some Vedic-specific keywords
                vedic_keywords = ['wisdom', 'divine', 'sacred', 'prayer', 'hymn', 'vedic']
                keywords.extend(vedic_keywords[:3])  # Add a few vedic terms
                keywords = list(dict.fromkeys(keywords))  # Remove duplicates
                
                # Create resource object
                resource = {
                    'id': resource_id,
                    'type': 'ResourceType.VEDA',  # You'll need to define this in your types
                    'reference': reference,
                    'text': translation,
                    'sanskritText': sanskrit_text,  # Using sanskrit instead of arabic
                    'devanagariText': main_text,   # Additional field for Devanagari
                    'keywords': keywords
                }
                
                resources.append(resource)
                total_processed += 1
                
                # Progress indicator
                if total_processed % 1000 == 0:
                    print(f"Processed {total_processed} verses...")
    
    print(f"Total verses processed: {total_processed}")
    print(f"Writing to {output_file}...")
    
    # Generate TypeScript output
    generate_typescript_output(resources, output_file)

def generate_typescript_output(resources, output_file):
    """Generate TypeScript file with the converted data"""
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write("import { VedicResource, ResourceType } from '../types';\n\n")
        f.write("// Converted Rig Veda dataset\n")
        f.write(f"// Total verses: {len(resources)}\n\n")
        f.write("export const VEDIC_KNOWLEDGE_BASE: VedicResource[] = [\n")
        
        for i, resource in enumerate(resources):
            f.write("  {\n")
            f.write(f"    id: '{resource['id']}',\n")
            f.write(f"    type: {resource['type']},\n")
            f.write(f"    reference: '{resource['reference']}',\n")
            f.write(f"    text: `{resource['text']}`,\n")
            f.write(f"    sanskritText: '{resource['sanskritText']}',\n")
            f.write(f"    devanagariText: '{resource['devanagariText']}',\n")
            f.write(f"    keywords: {json.dumps(resource['keywords'])}\n")
            f.write("  }")
            
            if i < len(resources) - 1:
                f.write(",\n")
            else:
                f.write("\n")
        
        f.write("];\n\n")
        f.write("export const getRandomVedicInspiration = (): VedicResource => {\n")
        f.write("  return VEDIC_KNOWLEDGE_BASE[Math.floor(Math.random() * VEDIC_KNOWLEDGE_BASE.length)];\n")
        f.write("};\n")

# Usage with your specific file names
if __name__ == "__main__":
    input_file = 'complete_rigveda_all_mandalas.json'
    output_file = 'data.ts'  # Adding .ts extension for TypeScript
    
    try:
        convert_vedic_to_resource_format(input_file, output_file)
        print(f"Conversion completed successfully!")
        print(f"Output file: {output_file}")
    except FileNotFoundError:
        print(f"Error: Could not find {input_file}")
        print("Make sure the file is in the same directory as this script.")
    except Exception as e:
        print(f"Error during conversion: {e}")
        