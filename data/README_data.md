# `data/` — README_data.md

This README explains the data processing scripts, input files, outputs, and integration steps used to convert raw scripture datasets (Qur’an CSVs and Rig Veda JSON) into TypeScript data files that your app consumes (`IslamicScripturesData.ts` and `HinduScripturesData.ts`).

> Put this file in the `data/` folder next to the raw inputs and the generated `.ts` outputs.

---

## Contents

* `quran.py` — conversion script for Qur’an CSVs -> `quran_data.ts`
* `convert_vedic.py` — conversion script for Rig Veda JSON -> `data.ts`
* Input files (not included in repo):

  * Qur’an CSVs: `1.csv`, `2.csv`, ..., `114.csv` (from Kaggle dataset you downloaded https://www.kaggle.com/datasets/yasirabdaali/the-holy-quran-dataset)
  * Rig Veda JSON: `complete_rigveda_all_mandalas.json` https://www.kaggle.com/datasets/varunrajuvangar/rigved-all-sukta-verses-and-meaning-dataset
* Generated TypeScript outputs:

  * `quran_data.ts` (temporary generation file) → copy/paste into `IslamicScripturesData.ts`
  * `data.ts` (temporary generation file) → copy/paste into `HinduScripturesData.ts`

---

## Quick overview — what each script does

### `quran.py`

```python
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
```

* Reads Qur’an CSV files (`1.csv` through `114.csv`) created from the Kaggle dataset.
* Parses the `verses` column (which contains a JSON/dictionary-like string) to extract:

  * Arabic text (`content`)
  * English translation (`translation_eng`)
  * Verse `id` used for creating a stable resource id
* Generates a resource object per verse with fields expected by your frontend:

  ```ts
  {
    id: 'quran-<surah>-<verse>',
    type: ResourceType.QURAN,
    reference: 'Surah <Name> <surah>:<verse>',
    text: '<english translation>',
    arabicText: '<arabic text>',
    keywords: [ ... up to 7 keywords ... ]
  }
  ```
* Generates `quran_data.ts` containing:

  * `export const KNOWLEDGE_BASE: IslamicResource[] = [...]`
  * `export const getRandomInspiration = () => ...`

Important notes:

* The script does basic cleaning (removes footnote numbers, excessive whitespace).
* Keywords are generated by `generate_keywords_from_translation()` using a small heuristic list (common words excluded, prioritized Islamic terms). Limit: **7 keywords**.
* The script attempts to parse verse strings using `json.loads()` with fallbacks to `ast.literal_eval()`; parsing errors are logged and skipped.

---

### `convert_vedic.py`

```python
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
```

* Reads Rig Veda JSON `complete_rigveda_all_mandalas.json`.
* Iterates Mandalas → Sukta → Rik entries and creates Vedic resources with fields:

  ```ts
  {
    id: 'rigveda-<mandala>-<sukta>-<rik>',
    type: ResourceType.VEDA,
    reference: 'Rig Veda <mandala>.<sukta>.<rik>',
    text: `<translation>`,                // backticked template string
    sanskritText: '<sanskrit text>',
    devanagariText: '<devanagari text>',
    keywords: [ ... up to 7 keywords ... ]
  }
  ```
* Generates `data.ts` with:

  * `export const VEDIC_KNOWLEDGE_BASE: VedicResource[] = [...]`
  * `export const getRandomVedicInspiration = () => ...`

Important notes:

* `generate_keywords_from_translation()` is a simple keyword extractor — consider improving for semantic relevance.
* Adds a few Vedic-specific keywords by default (e.g., `wisdom`, `divine`, `vedic`).

---

## How to run (regenerate outputs)

1. Place raw files in the `data/` folder:

   * Qur’an CSVs: `1.csv` … `114.csv`
   * Rig Veda JSON: `complete_rigveda_all_mandalas.json`

2. Ensure you have Python 3.7+ installed.

3. Run the Qur’an conversion:

   ```bash
   # from the data/ folder or point to files appropriately
   python quran.py
   ```

   * Output: `quran_data.ts`

4. Run the Vedic conversion:

   ```bash
   python convert_vedic.py
   ```

   * Output: `data.ts`

5. Move/copy the generated TypeScript contents into your project:

   * Copy `quran_data.ts` content into `data/IslamicScripturesData.ts` (or replace the file).
   * Copy `data.ts` content into `data/HinduScripturesData.ts` (or replace the file).

6. Run your frontend dev server (e.g., `npm run dev`) and confirm imports compile.

---

## Expected TypeScript shapes (check `../types.ts`)

Make sure your TypeScript types align with these generated fields.

**IslamicResource (example)**

```ts
interface IslamicResource {
  id: string;
  type: ResourceType; // e.g., ResourceType.QURAN
  reference: string; // "Surah <Name> <surah>:<verse>"
  text: string;      // english translation
  arabicText?: string; // original Arabic string (may be empty)
  keywords: string[]; // up to 7
}
```

**VedicResource (example)**

```ts
interface VedicResource {
  id: string;
  type: ResourceType; // e.g., ResourceType.VEDA
  reference: string;  // "Rig Veda <mandala>.<sukta>.<rik>"
  text: string;       // english translation (backticked template allowed)
  sanskritText?: string;
  devanagariText?: string;
  keywords: string[]; // up to 7
}
```

If your `types.ts` uses different names, update either `types.ts` or the generator scripts accordingly.

---

## Caveats, known issues & suggestions

* **Parsing quirks**:

  * The Qur’an CSV’s `verses` column may be stored as a Python-like dict or JSON string. The script first tries `json.loads()` and falls back to `ast.literal_eval()`. Some malformed rows may still fail; check the printed errors and the raw CSV row to fix issues.
  * Verse ID extraction uses `verse_data.get('id', '')` and a `split('.')` approach — verify that the produced `resource_id` and `reference` match expected verse numbering. If you notice off-by-one or swapped surah/verse numbers, update the parsing logic.

* **Unicode & escaping**:

  * Arabic / Devanagari / Sanskrit text contains Unicode characters. Both scripts write files in UTF-8 — ensure your editor and TypeScript toolchain read UTF-8.
  * `quran.py` escapes backticks and newlines and writes `text` in single quotes. `convert_vedic.py` writes `text` using template literals (backticks). After generation, run your project’s formatter (Prettier/ESLint) to normalize string escaping.
  * Test that apostrophes (`'`) and backticks in translations don’t break the output. If they do, update the escaping in the scripts.

* **Keyword heuristics**:

  * Current keyword generators are heuristic and conservative (max 7 keywords). They work reasonably well for search seeding but are not semantic. Consider:

    * Using a language model / embedding-based keyword extractor for higher relevance.
    * Expanding stopword lists or stemming logic.
    * Including lemma-based variants.

* **Dataset licensing & attribution**:

  * You downloaded datasets from Kaggle. **Confirm and comply** with the Kaggle dataset license and any upstream source licenses for the Qur’an and Rig Veda translations before publishing or redistributing.
  * Add attribution comments/credits in the generated `.ts` files if required by the dataset license.

* **Bundle size & performance**:

  * Generated `.ts` files can be large (tens/hundreds of MB) if you include every verse/rig. Consider:

    * Loading data on-demand or from a server/hosted vector store.
    * Compiling a compact vector index offline and shipping only the index + metadata.
    * Splitting knowledge base into multiple files and lazy-loading in the app.

* **TypeScript import paths**:

  * The scripts put `import { ... } from '../types';` at the top of generated files — ensure the relative path is correct from `data/` to your `types.ts`.

---

## Validation & formatting

* After generation, run:

  ```bash
  # in project root (if you have npm scripts)
  npm run format   # Prettier / ESLint format
  npm run build    # ensure the TS build passes
  ```
* If you don't have formatting set up, run Prettier manually:

  ```bash
  npx prettier --write data/IslamicScripturesData.ts data/HinduScripturesData.ts
  ```

---

## Troubleshooting tips

* `Error: 1.csv not found` — ensure you run `python quran.py` from the folder where the CSVs live, or adjust paths in the script.
* `JSONDecodeError` / `ast` errors — inspect the problematic row printed in the console and correct quotes/brackets.
* `Encoding errors` — open files in UTF-8 and re-save; on Windows, use `encoding='utf-8-sig'` if needed.
* App fails to compile due to huge generated file — try loading a small sample first (e.g., first 100 resources) to validate shape and types.

---

## Recommended next steps & improvements

* Add a small `validate_data.py` that:

  * Verifies each generated resource has required fields.
  * Ensures `keywords` is an array and non-empty.
  * Prints a summary of counts per surah/mandala.
* Replace heuristic keywords with embedding-based keywords (generate embeddings offline).
* Add license/attribution block to generated files automatically.
* Consider storing large knowledge bases as JSON assets and fetching at runtime rather than compiling them into the client bundle.

---

## Attribution / Sources

* Qur’an dataset: downloaded from Kaggle (from the provided link). Verify license/attribution before redistribution.
* Rig Veda dataset: downloaded from Kaggle (from the provided link). Verify license/attribution before redistribution.

---

## Contact / Maintainer

If you need help improving the scripts (better keywording, safer escaping, chunked TS output, or building a validation tool), contact:

**Faizan Hassan** — GitHub: `https://github.com/Thefaizanhassan`

---

## Example quick-run (summary)

```bash
# in data/ directory (where 1.csv..114.csv and complete_rigveda_all_mandalas.json exist)
python quran.py
# => quran_data.ts

python convert_vedic.py
# => data.ts

# copy resulting file contents:
# quran_data.ts  ->  ../data/IslamicScripturesData.ts
# data.ts        ->  ../data/HinduScripturesData.ts
```
