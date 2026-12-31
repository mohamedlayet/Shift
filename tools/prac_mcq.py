"""Electronic questions are choices: turn the practical bank's written questions into MCQ.
Run once: python -I tools/prac_mcq.py. Each line: question | right answer | wrong ; wrong ; wrong | picture number (optional).
The first question of a block keeps the old id, so progress on it stays. The full model answer (ma) stays and shows after answering.
Pharma keeps its written questions (the official exam has 3 essays) and gets the ready choices from src/6e-osce.js."""
import json, re, random, pathlib, ast
R = pathlib.Path(__file__).resolve().parent.parent; F = R / 'data/final_q.json'
T = r'''
@f2p-path-1
This localized swelling is a pus-filled cavity surrounded by a pyogenic membrane. What is the lesion? | Abscess | Cellulitis ; Granulation tissue ; Lipoma | 1
Which organism causes abscess, furuncle and carbuncle? | Staphylococcus aureus | Mycobacterium tuberculosis ; Clostridium tetani ; Corynebacterium diphtheriae
@f2p-path-29
This is acute suppurative inflammation. Which inflammatory cells predominate? | Neutrophils | Eosinophils ; Lymphocytes ; Plasma cells | 1
What are pus cells? | Dead neutrophils | Dead lymphocytes ; Epithelioid cells ; Fibroblasts
@f2p-path-2
This small abscess started in a hair follicle. What is it called? | Furuncle (boil) | Carbuncle ; Cellulitis ; TB granuloma | 1
@f2p-path-3
These communicating deep abscesses open onto the skin by multiple sinuses. What is the lesion? | Carbuncle | Furuncle (boil) ; Cellulitis ; Lipoma | 1
What are the common sites of a carbuncle? | Nape of the neck, scalp and buttocks | Interdigital webs, wrist and popliteal folds ; Nasolabial folds and around the eyes ; Uterus, esophagus and stomach
@f2p-path-4
This suppurative inflammation spreads diffusely and is not localized. What is it? | Cellulitis | Abscess ; Furuncle (boil) ; Carbuncle | 1
Which organism causes cellulitis in your file? | Streptococcus pyogenes | Mycobacterium tuberculosis ; Clostridium tetani ; Corynebacterium diphtheriae
@f2p-path-5
This appendix has neutrophils and necrotic debris in its lumen, with ulcerated mucosa. What is the diagnosis? | Acute suppurative appendicitis | Tubular adenoma ; Adenocarcinoma ; TB granuloma | 1
In acute suppurative appendicitis, how far does the inflammation extend? | Through the whole wall (transmural) | Mucosa only ; Serosa only ; Lumen only
@col-path-1
Acute inflammation is classified into: | Suppurative and non-suppurative | Specific and non-specific ; Caseating and non-caseating ; Reversible and irreversible
Granulomatous inflammation belongs to which type? | Chronic specific inflammation | Chronic non-specific inflammation ; Acute suppurative inflammation ; Acute non-suppurative inflammation
@col-path-2
Which group contains only localized suppurative lesions? | Abscess, furuncle and carbuncle | Abscess, furuncle and cellulitis ; Cellulitis and carbuncle ; Cellulitis and abscess
@f2p-path-6
This granuloma has central caseating necrosis. Which granuloma is it? | TB granuloma | Sarcoidosis granuloma ; Bilharzial granuloma | 1
What do the nuclei of Langhans giant cells look like? | Arranged in a horseshoe shape | Cigar-shaped and central ; Flattened by a fat vacuole ; Palisading at the edge of a nest
How is the TB granuloma classified? | Chronic specific infective caseating | Chronic specific infective non-caseating ; Chronic specific idiopathic non-caseating ; Chronic non-specific
@f2p-path-8
This granuloma formed around parasitic ova. Which granuloma is it? | Bilharzial granuloma | TB granuloma ; Sarcoidosis granuloma | 1
Which cells predominate in a parasitic granuloma? | Eosinophils | Neutrophils ; Fat cells ; Smooth muscle cells
@f2p-path-7
This non-caseating granuloma is of unknown etiology. What is the diagnosis? | Sarcoidosis granuloma | TB granuloma ; Bilharzial granuloma | 1
Which bodies can be seen in the giant cells of sarcoidosis? | Asteroid and Schaumann bodies | Keratin pearls ; Bilharzial ova ; Strap cells
@col-path-3
Which pair contains only non-caseating granulomas? | Sarcoidosis and bilharzial granuloma | TB granuloma and sarcoidosis ; TB granuloma and bilharzial granuloma
@f2p-path-10
This wound bed is red, moist, granular and highly vascular. What is it? | Granulation tissue | TB granuloma ; Squamous cell papilloma ; Hyaline change | 1
What are the microscopic components of granulation tissue? | New capillaries, inflammatory cells and fibroblasts | Epithelioid cells, giant cells and caseation ; Nests of squamous cells and keratin pearls ; Smooth muscle bundles and fat cells
Which collagen types are found in this granulation tissue? | Types I and III | Types II and IV ; Type II only ; Type IV only | 2
@f2p-path-9
This kidney is enlarged, heavier and pale because water accumulated in its cells. What is the lesion? | Cloudy swelling | Fatty change ; Hyaline change ; Renal hypertrophy | 1
What does the nucleus of the tubular cells look like in cloudy swelling? | Normal | Pushed to the periphery ; Hyperchromatic and pleomorphic ; Cigar-shaped | 2
@f2p-path-11
This liver is enlarged, pale yellow, soft and greasy. What is the lesion? | Fatty change (steatosis) | Cloudy swelling ; Hyaline change ; Adenocarcinoma | 1
Why do the liver cells have a signet-ring appearance in fatty change? | Fat vacuoles push the nucleus to the periphery | Water fills the nucleus ; Hyaline protein surrounds the cell ; Keratin collects in the center | 2
@f2p-path-31
Which pair contains only reversible cell injury? | Cloudy swelling and fatty change | Necrosis and apoptosis ; Fatty change and necrosis ; Cloudy swelling and apoptosis
@f2p-path-12
What is the change in this splenic capsule? | Hyalinosis | Fatty change ; Cloudy swelling ; Caseation | 2
How does hyaline material look in this splenic blood vessel? | Homogeneous, pink and structureless | Clear vacuoles inside the cells ; Eosinophilic granules inside the cells ; Horseshoe-shaped nuclei | 1
@f2p-path-30
Which adaptive change does the larger kidney show? | Hypertrophy | Metaplasia ; Hyalinosis ; Fatty change | 1
@f2p-path-13
This endometrium has crowded, back-to-back glands. Which growth disturbance is it? | Hyperplasia | Metaplasia ; Hypertrophy | 1
What happens to the gland-to-stroma ratio in endometrial hyperplasia? | It increases | It decreases ; It stays the same
@f2p-path-14
Which growth disturbance does this bronchial wall show? | Squamous metaplasia | Hypertrophy ; Intestinal metaplasia ; Squamous cell papilloma | 1
What causes squamous metaplasia of the bronchi in your file? | Chronic irritation by cigarette smoke | Gastric acid reflux ; Trauma of a stone ; Bilharzial infection
@f2p-path-16
What is the epithelial change in this urinary bladder? | Transitional to keratinized squamous | Squamous to columnar ; Ciliated columnar to squamous ; Squamous to transitional | 1
Which of these causes squamous metaplasia of the urinary bladder in your file? | Trauma of a stone | Gastric acid reflux ; Sun exposure ; Loss of the other kidney
@f2p-path-15
What is the epithelial change in Barrett’s esophagus? | Stratified squamous to columnar | Columnar to stratified squamous ; Transitional to squamous ; Columnar to transitional
What causes Barrett’s esophagus? | Gastric acid reflux (GERD) | Trauma of a stone ; Bilharzial infection ; Sun exposure
@col-path-4
Metaplasia is: | Transformation of one differentiated cell type to another | An increase in the number of cells ; An increase in the size of cells ; An accumulation of water inside the cell
@f2p-path-17
What is the diagnosis of this benign, cauliflower-like growth of surface epithelium? | Squamous cell papilloma | Lipoma ; Leiomyoma ; Adenoma | 1
What is the state of the basement membrane in squamous cell papilloma? | Intact | Invaded by malignant nests ; Replaced by keratin pearls ; Destroyed by caseation | 2
What forms the central core of a squamous cell papilloma? | Fibrovascular connective tissue | Smooth muscle bundles ; Adult fat cells ; Caseating necrosis
@f2p-path-18
This is a benign glandular tumor of the intestine. What is it? | Adenoma | Adenocarcinoma ; Leiomyoma ; Lipoma | 1
What does the cut section of an intestinal adenoma look like? | Homogeneous, with no hemorrhage or necrosis | Whorly and grayish-white ; Fleshy, with extensive hemorrhage and necrosis ; Pale yellow and greasy
@f2p-path-20
These benign-looking glands proliferate in a tubular pattern in the intestine. What is the diagnosis? | Tubular adenoma | Adenocarcinoma ; Squamous cell papilloma ; Leiomyoma | 1
What fills the lumen of the cystically dilated glands in a tubular adenoma? | Mucous secretions | Keratin ; Pus ; Caseous material
@f2p-path-19
What is the diagnosis of this capsulated, pale yellow, greasy mass? | Lipoma | Leiomyoma ; Adenoma ; Rhabdomyosarcoma | 1
Which cells make up this tumor? | Adult fat cells | Smooth muscle cells ; Squamous cells ; Rhabdomyoblasts | 2
@f2p-path-34
This jar holds a mass covered by a skin ellipse, with yellow lobules separated by thin septa. What is the diagnosis? | Subcutaneous lipoma | Leiomyoma ; Fibrosarcoma ; Squamous cell papilloma | 1
@f2p-path-21
These interlacing bundles have long spindle cells with blunt, cigar-shaped nuclei. What is this benign tumor? | Leiomyoma | Lipoma ; Adenoma ; Squamous cell papilloma | 1
What is the common site of leiomyoma? | Uterus | Esophagus ; Skin ; Urinary bladder
@f2p-path-32
What does the cut section of this uterine leiomyoma look like? | Grayish-white and whorly | Pale yellow and greasy ; Red, moist and granular ; Fleshy, with hemorrhage and necrosis | 1
A leiomyoma that sits inside the myometrium is called: | Intramural | Subserous ; Submucous
@f2p-path-33
This enlarged uterus has several well-circumscribed, whorly masses. What is the diagnosis? | Multiple uterine leiomyomas | Leiomyosarcoma ; Endometrial hyperplasia ; Adenocarcinoma | 1
@col-path-5
Which benign tumor arises from surface epithelium? | Squamous cell papilloma | Adenoma ; Lipoma ; Leiomyoma
Which pair contains only benign mesenchymal tumors? | Lipoma and leiomyoma | Adenoma and lipoma ; Papilloma and adenoma ; Papilloma and leiomyoma
@f2p-path-24
What is the diagnosis of this locally malignant tumor of the face? | Basal cell carcinoma | Squamous cell carcinoma ; Adenocarcinoma ; Fibrosarcoma | 1
Which microscopic feature points to basal cell carcinoma? | Peripheral palisading | Keratin pearls ; Herringbone pattern ; Strap cells | 2
What do the edges of a rodent ulcer look like? | Raised, inverted and beaded | Raised and everted ; Flat and smooth
@f2p-path-23
This malignant skin ulcer has raised, everted edges. What is the diagnosis? | Squamous cell carcinoma | Basal cell carcinoma ; Squamous cell papilloma ; Carbuncle | 1
Which structures form in the center of the nests in squamous cell carcinoma? | Keratin pearls | Asteroid bodies ; Caseating necrosis ; Mucous secretions | 2
Which group lists features of atypia? | Pleomorphism, loss of orientation and hyperchromasia | Hyperkeratosis, acanthosis and parakeratosis ; Redness, hotness and swelling ; Epithelioid cells, giant cells and fibroblasts
@f2p-path-25
What is the diagnosis of this malignant colon mass? | Adenocarcinoma | Tubular adenoma ; Leiomyosarcoma ; Squamous cell carcinoma | 2
What happens to the N/C ratio of the malignant glandular cells in adenocarcinoma? | It increases | It decreases ; It stays normal | 3
Which of these is NOT a gross picture of adenocarcinoma of the colon? | Capsulated greasy mass | Malignant ulcer ; Fungating polypoid mass ; Infiltrative type
@f2p-path-26
This malignant tumor shows skeletal muscle differentiation. What is it? | Rhabdomyosarcoma | Leiomyosarcoma ; Fibrosarcoma ; Leiomyoma | 1
Which cells are typical of rhabdomyosarcoma? | Strap, tadpole and tennis-racket cells | Langhans giant cells ; Basaloid cells with palisading ; Epithelioid cells | 2
@f2p-path-27
This is a malignant smooth muscle tumor of the uterus. What is it? | Leiomyosarcoma | Leiomyoma ; Rhabdomyosarcoma ; Adenocarcinoma | 1
Which finding separates leiomyosarcoma from leiomyoma? | Tumor necrosis and abnormal mitoses | Spindle-shaped cells ; Cigar-shaped nuclei ; Smooth muscle origin
@f2p-path-28
Which malignant tumor shows this herringbone pattern of spindle cells? | Fibrosarcoma | Leiomyosarcoma ; Rhabdomyosarcoma ; Squamous cell carcinoma | 1
Fibrosarcoma arises from: | Fibroblasts of fibrous tissue | Smooth muscle ; Skeletal muscle ; Fat cells
@col-path-6
Malignant mesenchymal tumors are called: | Sarcomas | Carcinomas ; Adenomas ; Papillomas
Which malignant tumor arises from glandular epithelium? | Adenocarcinoma | Squamous cell carcinoma ; Basal cell carcinoma ; Fibrosarcoma

@f2p-pa-1
What is the second intermediate host of Heterophyes heterophyes? | Boury and bolty fish | Pirenella conica snail ; Rat flea larva ; Dog flea larva
What is the infective stage of Heterophyes heterophyes? | Encysted metacercaria | Mature egg ; Cysticercoid larva ; Mature quadri-nucleated cyst
What is the diagnostic stage of Heterophyes heterophyes? | Mature egg in stool | Encysted metacercaria in fish ; Gravid segment in stool ; Trophozoite in stool
Which animals are reservoir hosts of Heterophyes heterophyes? | Dogs and cats | Rats and mice ; Boury and bolty fish ; Pirenella conica snails
@f2p-pa-4
Which role does the Pirenella conica snail play for Heterophyes heterophyes? | First intermediate host | Second intermediate host ; Definitive host ; Reservoir host
@f2p-pa-5
Bulinus truncatus snail is the intermediate host of: | Schistosoma haematobium | Schistosoma mansoni ; Fasciola gigantica ; Heterophyes heterophyes
@f2p-pa-6
Which snail is the intermediate host of Schistosoma mansoni? | Biomphalaria alexandrina | Bulinus truncatus ; Lymnaea cailliaudi ; Pirenella conica
@f2p-pa-7
Which snail is the intermediate host of Fasciola gigantica? | Lymnaea cailliaudi | Bulinus truncatus ; Biomphalaria alexandrina ; Pirenella conica
@f2p-pa-8
What are the infective stages of Hymenolepis nana? | Mature egg or cysticercoid larva | Encysted metacercaria ; Mature quadri-nucleated cyst ; Trophozoite
What is the diagnostic stage of Hymenolepis nana? | Mature egg and gravid segment in stool | Egg packets in stool ; Cyst and trophozoite in stool ; Encysted metacercaria
What is the reservoir host of Hymenolepis nana? | Rat | Dog ; Cat ; Bolty fish
@f2p-pa-11
What is the intermediate host of Hymenolepis diminuta? | Rat flea larva | Dog flea larva ; Boury and bolty fish ; It has no intermediate host
How does man get infected with Hymenolepis diminuta? | Swallowing rat fleas that contain the cysticercoid larva | Eating undercooked fish ; Direct contact with a patient ; Sexual transmission
@f2p-pa-15
What is the intermediate host of Dipylidium caninum? | Dog and cat flea larvae | Boury and bolty fish ; Pirenella conica snail ; It has no intermediate host
What is the diagnostic stage of Dipylidium caninum? | Egg packets and gravid segments in stool | Un-embryonated eggs in stool ; Encysted metacercaria ; Cyst and trophozoite in stool
@f2p-pa-18
What is the definitive host of Ascaris lumbricoides? | Man only | Dogs and cats ; Rats and mice ; Fish-eating animals
What is the infective stage of Ascaris lumbricoides? | Mature egg containing the 2nd-stage rhabditiform larva | Un-embryonated egg ; Cysticercoid larva ; Encysted metacercaria
What is the diagnostic stage of Ascaris lumbricoides? | Un-embryonated eggs in stool | Egg packets in stool ; Trophozoite in stool ; Gravid segments in stool
@f2p-pa-23
Which stages of Giardia lamblia are found in stool for diagnosis? | Mature cyst and trophozoite | Egg packets and gravid segments ; Un-embryonated eggs ; Encysted metacercaria
Besides the small intestine, where can Giardia lamblia sometimes live? | Bile duct and gall bladder | Urethra and prostate ; Hair follicles ; Upper layers of the epidermis
@f2p-pa-25
What is both the infective and the diagnostic stage of Trichomonas vaginalis? | Trophozoite | Quadri-nucleated cyst ; Mature egg ; Cysticercoid larva
Where does Trichomonas vaginalis live in males? | Urethra and prostate | Small intestine ; Bile duct and gall bladder ; Hair follicles
@f2p-pa-26
Which diseases are transmitted by Culex? | Elephantiasis and Rift Valley fever | Yellow fever and dengue fever ; Plague and murine typhus ; Trench fever and epidemic typhus
Which mosquito larva has a long, narrow breathing siphon? | Culex | Aedes ; Anopheles
Which mosquito lays its eggs clustered in a raft? | Culex | Aedes ; Anopheles
@f2p-pa-49
Besides human malaria, which parasite can Anopheles transmit? | Wuchereria bancrofti | Dipylidium caninum ; Trichomonas vaginalis ; Giardia lamblia
Which adult mosquito rests at a 45° angle to the surface? | Anopheles | Culex ; Aedes
Which mosquito larva has no siphon and lies parallel to the water surface? | Anopheles | Culex ; Aedes
Which mosquito egg is boat-shaped with lateral air floats? | Anopheles | Culex ; Aedes
@f2p-pa-27
Which mosquito transmits yellow fever? | Aedes | Culex ; Anopheles
Which adult mosquito is striped black and white? | Aedes | Culex ; Anopheles
Which mosquito larva has a short, stout siphon? | Aedes | Culex ; Anopheles
@f2p-pa-34
Which diseases are transmitted by fleas? | Plague, murine typhus and Salmonella | Epidemic typhus and trench fever ; Yellow fever and dengue fever ; Malaria and elephantiasis
Which flea has both genal and pronotal combs? | Ctenocephalides | Pulex irritans ; Xenopsylla cheopis
Which structure tells you a flea is male? | Coiled aedeagus | Spermatheca ; Genal comb ; Pronotal comb
@f2p-pa-37
Which diseases are transmitted by lice (Pediculus)? | Epidemic typhus, trench fever and epidemic relapsing fever | Plague, murine typhus and Salmonella ; Yellow fever and dengue fever ; Malaria and elephantiasis
What does the posterior end of a female Pediculus look like? | Notched (bilobed) | Pointed, with an aedeagus ; Ending in a breathing siphon
@f2p-pa-40
Which diseases does your file link to the bed bug? | Chagas disease and epidemic relapsing fever | Plague and murine typhus ; Yellow fever and dengue fever ; Malaria and elephantiasis
What does the posterior end of a male bed bug look like? | Pointed | Rounded ; Notched (bilobed)
@f2p-pa-43
What is the causative organism of scabies? | Sarcoptes scabiei | Demodex folliculorum ; House dust mite ; Cimex lectularius
@f2p-pa-44
Who mostly gets crusted (Norwegian) scabies? | Immunocompromised people | People with allergic rhinitis ; People with bronchial asthma
@f2p-pa-45
Which are common sites of Sarcoptes scabiei? | Interdigital webs, wrist and popliteal folds | Hair follicles around the mouth and eyes ; Small intestine and bile duct ; Urethra and prostate
Where in the skin does Sarcoptes scabiei live? | Upper layers of the epidermis | Subcutaneous fat ; Deep dermis ; Skeletal muscle
@f2p-pa-46
Which mite is linked to bronchial asthma and allergic rhinitis? | House dust mite | Sarcoptes scabiei ; Demodex folliculorum
@f2p-pa-47
Where does Demodex folliculorum live? | Hair follicles and nasolabial folds | Interdigital webs ; Beds and mattresses ; Small intestine
Which disease is caused by Demodex folliculorum? | Demodicosis | Scabies ; Pediculosis ; Trench fever

@f2p-ml-1
On the student microscope the eyepiece is 10× and the high-power objective is 40×. What is the total magnification? | 400× | 50× ; 40× ; 100× | 1
Which lens is used to study bacteria? | Oil immersion lens (100×) | High-power lens (40×) ; Eyepiece (10×)
@f2p-ml-37
Which part does arrow B point to? | Objective lens | Eyepiece (ocular lens) ; Light source (illuminator) | 1
@f2p-ml-2
Which microscope is the one used by students? | Light microscope | Electron microscope ; Fluorescence microscope ; Dark-field microscope
@f2p-ml-3
Differential staining uses: | Two contrasting stains | One stain only ; No stain
Which stain is the acid-fast stain? | Ziehl-Neelsen stain | Gram stain ; Simple stain
@f2p-ml-4
What is the role of iodine in the Gram stain? | Mordant (fixation) | Primary stain ; Decolorizer ; Counterstain
Which step comes directly after washing off the iodine? | Decolorizing with 95% alcohol | Adding crystal violet ; Adding the counterstain ; Heat fixation
Which counterstain is used in the Gram stain? | Basic fuchsin / safranin | Crystal violet ; Iodine ; 95% alcohol
@f2p-ml-5
Which bacteria lack catalase and superoxide dismutase? | Obligate anaerobes | Obligate aerobes ; Facultative anaerobes ; Micro-aerophilic bacteria
@f2p-ml-38
Which group contains only enriched media? | Blood agar, chocolate agar and Löffler’s serum | Peptone water, nutrient broth and nutrient agar ; TCBS, MacConkey’s agar and MSA ; Robertson cooked meat and deep agar
@f2p-ml-6
This simple liquid medium is used as a base for other media. What is it? | Peptone water | Robertson cooked meat ; Löffler’s serum ; Blood agar | 1
@f2p-ml-7
What is this nutrient broth used for? | Culture of bacteria | Showing the type of hemolysis ; Isolation of Vibrio cholerae ; Isolation of Mycobacterium tuberculosis | 1
How are peptone water, nutrient broth and nutrient agar sterilized? | Autoclaving | Flaming ; Filtration ; Hot air oven
@f2p-ml-8
This simple solid medium is the only one that shows S. aureus pigment. What is it? | Nutrient agar | Blood agar ; MacConkey’s agar ; Mannitol salt agar | 1
@f2p-ml-9
Which enriched medium shows the type of bacterial hemolysis? | Blood agar | Nutrient agar ; MacConkey’s agar ; Löffler’s serum | 1
How is blood agar prepared? | Autoclave the nutrient agar, then add the blood | Add the blood, then autoclave everything ; Heat the blood with bile salts ; Mix 3 parts serum with 1 part glucose broth
@f2p-ml-10
How is this chocolate agar made? | By heating blood agar at 100°C for 2 minutes | By adding blood without any heating ; By adding serum to glucose broth ; By adding bile salts to nutrient agar | 1
@f2p-ml-11
What is the composition of this Löffler’s serum medium? | 3 parts serum + 1 part glucose broth | 1 part serum + 3 parts glucose broth ; Heated blood agar ; Nutrient agar + blood | 1
Which organism is isolated on Löffler’s serum? | Corynebacterium diphtheriae | Vibrio cholerae ; Mycobacterium tuberculosis ; Neisseria
@f2p-ml-12
Which organism is cultured on this Lowenstein-Jensen medium? | Mycobacterium tuberculosis | Corynebacterium diphtheriae ; Vibrio cholerae ; Neisseria | 1
Which substance makes Lowenstein-Jensen medium selective? | Malachite green | Bile salts ; Neutral red ; High salt | 2
@f2p-ml-13
Which organism is isolated on this TCBS agar? | Vibrio cholerae | Mycobacterium tuberculosis ; Corynebacterium diphtheriae ; Staphylococcus aureus | 1
What are the test sugar and indicator of TCBS? | Sucrose and bromothymol blue | Lactose and neutral red ; Mannitol and phenol red ; Glucose and malachite green
@f2p-ml-14
This medium isolates the Enterobacteriaceae family. What is it? | MacConkey’s agar | TCBS agar ; Mannitol salt agar ; Lowenstein-Jensen medium | 1
What makes MacConkey’s agar selective? | Bile salts | Malachite green ; Alkaline pH ; High salt
What are the test sugar and indicator of MacConkey’s agar? | Lactose and neutral red | Sucrose and bromothymol blue ; Mannitol and phenol red ; Glucose and malachite green
@f2p-ml-15
What makes this mannitol salt agar selective for staphylococci? | High salt (7.5% NaCl) | Bile salts ; Malachite green ; Alkaline pH | 1
What are the test sugar and indicator of mannitol salt agar? | Mannitol and phenol red | Lactose and neutral red ; Sucrose and bromothymol blue ; Glucose and malachite green
@f2p-ml-16
What is this medium for anaerobic bacteria? | Robertson cooked meat | Peptone water ; Löffler’s serum ; Lowenstein-Jensen medium | 1
@f2p-ml-39
What is this apparatus? | Anaerobic gas pack jar | Autoclave ; Hot air oven ; Plasma sterilizer | 1
What is the anaerobic gas pack jar used for? | Culture of anaerobic and microaerophilic bacteria | Sterilization by dry heat ; Sterilization by filtration ; Measuring antibiotic sensitivity
@f2p-ml-17
How is this bacteriological loop sterilized? | Flaming (red heat) | Autoclaving ; Filtration ; Gas plasma | 1
@f2p-ml-40
What is this technique called? | Plating out (streak plate) | Disc diffusion ; E-test ; Heat fixation | 1
@f2p-ml-18
How are these staphylococci arranged? | Grape-like clusters | Chains ; Pairs (diplococci) | 1
@f2p-ml-41
Which type of hemolysis do these blood agar plates show? | Gamma (no hemolysis) | Beta (complete hemolysis) ; Alpha (incomplete hemolysis) | 1
Which organisms give gamma (no) hemolysis? | Staph. epidermidis and Staph. saprophyticus | Staph. aureus and Strept. pyogenes ; Pneumococci and Strept. viridans
@f2p-ml-25
These colonies have completely clear zones around them. Which type of hemolysis is this? | Beta | Alpha ; Gamma | 1
Which organisms give complete (beta) hemolysis? | Staph. aureus, Strept. pyogenes and Strept. agalactiae | Staph. epidermidis and Staph. saprophyticus ; Pneumococci and Strept. viridans
@f2p-ml-19
Why are these Staph. aureus colonies yellow on mannitol salt agar? | Mannitol fermentation | Endopigment production ; Sucrose fermentation ; Complete hemolysis | 1
@f2p-ml-20
Why are these Staph. aureus colonies golden-yellow on nutrient agar? | Endopigment production | Mannitol fermentation ; Lactose fermentation ; Incomplete hemolysis | 1
@f2p-ml-21
This test detects the enzyme that turns H2O2 into water and oxygen bubbles. What is it? | Catalase test | Coagulase test ; Oxidase test ; E-test | 1
Which organisms are catalase negative? | Streptococci | Staph. aureus ; Staph. epidermidis
@f2p-ml-22
This test is positive with Staph. aureus and negative with Staph. epidermidis. What is it? | Coagulase test | Catalase test ; Oxidase test ; E-test | 1
@f2p-ml-23
What is this antibiotic susceptibility test? | Disc diffusion test (Kirby-Bauer) | E-test ; Coagulase test ; Oxidase test | 1
@f2p-ml-42
This test uses a strip with an MIC scale. What is it? | E-test | Disc diffusion test ; Catalase test ; Oxidase test | 1
@f2p-ml-24
How are these Streptococcus pyogenes cells arranged? | Chains | Grape-like clusters ; Pairs (diplococci) | 1
@f2p-ml-26
Which type of hemolysis gives this greenish zone? | Alpha (incomplete) | Beta (complete) ; Gamma (none) | 1
Which organisms give greenish (alpha) hemolysis? | Pneumococci and Strept. viridans | Staph. aureus and Strept. pyogenes ; Staph. epidermidis and Staph. saprophyticus
@f2p-ml-27
These Gram-negative diplococci lie inside and outside pus cells. Which organism is it? | Neisseria | Streptococcus pyogenes ; Staphylococcus aureus ; Clostridium tetani | 1
@f2p-ml-43
Why is this Neisseria grown on chocolate agar? | It is fastidious and needs extra nutrition | It needs an alkaline pH ; It needs high salt ; It is an obligate anaerobe | 1
@f2p-ml-28
This is the key test for detecting Neisseria. What is it? | Oxidase test | Catalase test ; Coagulase test ; Disc diffusion test | 1
@f2p-ml-29
What gives Clostridium tetani its drum-stick appearance? | A spherical, terminal, bulging spore | A central spore that does not bulge ; Budding yeast cells ; Grape-like clusters | 1
Which medium is used to culture Clostridium tetani? | Robertson cooked meat | Lowenstein-Jensen medium ; TCBS agar ; Löffler’s serum
@f2p-ml-44
What are the Gram reaction and shape of organisms like E. coli and Klebsiella, shown here? | Gram-negative bacilli | Gram-positive bacilli ; Gram-negative diplococci ; Gram-positive cocci | 1
@f2p-ml-34
What are these Gram-positive budding cells? | Candida | Staphylococci ; Streptococci ; Neisseria | 1
Which description fits Candida? | Eukaryotic fungus | Prokaryotic bacterium ; Eukaryotic bacterium ; Prokaryotic fungus
@f2p-ml-47
Which medium are these Candida albicans colonies growing on? | Sabouraud dextrose agar (SDA) | Mannitol salt agar ; Chocolate agar ; TCBS agar | 1
How are Candida albicans colonies described? | Large, soft and cream-colored with a yeasty odor | Golden-yellow with an endopigment ; Greenish with incomplete hemolysis ; Small and yellow due to mannitol fermentation
@f2p-ml-49
Which alcohol concentration is used for hand hygiene? | 60%–90% | 5%–10% ; 20%–30% ; 40%–50%
Which concentration of povidone-iodine (Betadine) is used for hand hygiene? | 5%–10% | 60%–90% ; 20%–30% ; 40%–50%
@f2p-ml-50
In the 5 Moments for Hand Hygiene, which two moments come BEFORE an action? | Touching a patient and a clean / aseptic procedure | Touching a patient and touching the surroundings ; Body fluid exposure and an aseptic procedure ; Body fluid exposure and touching the surroundings
@f2p-ml-36
What is this sterilization instrument? | Autoclave | Hot air oven ; Plasma sterilizer ; Seitz filter | 1
How does the autoclave sterilize? | Steam above 100°C under pressure | Dry heat ; Filtration ; H2O2 gas plasma
@f2p-ml-51
What type of sterilization does this hot air oven use? | Dry heat | Moist heat under pressure ; Filtration ; Gas plasma | 1
@f2p-ml-52
What is this syringe filter used to sterilize? | Heat-labile fluids | Bacteriological loops ; Surgical instruments ; Glassware | 1
@f2p-ml-53
What is this instrument for sterilization by filtration? | Seitz filter | Syringe filter ; Autoclave ; Hot air oven | 1
@f2p-ml-54
What is this plasma sterilizer used for? | Heat-sensitive objects such as endoscopes | Culture media ; Bacteriological loops ; Heat-labile fluids | 1
Which substance does the plasma sterilizer use? | H2O2 | Steam ; Malachite green ; Bile salts
'''
OHL = dict(p1=9, p2=5, p3=4, p4=2, p5=6, p6=5)   # how the ready Pharma list (OH) splits into the practical parts, in order
PH = [('phar-p4', 'Order: 5 mg/kg Bretylium IV for a patient weighing 176 lb. The syringe has 500 mg in 10 ml. What volume do you give?', '8 ml', ['4 ml', '10 ml', '17.6 ml']),
      ('phar-p4', 'Order: Lidocaine 2 mg/min from a bag of 1 g in 250 ml, with a 60 gtt/ml set. How many drops per minute?', '30 drops/min', ['15 drops/min', '60 drops/min', '120 drops/min'])]
d = json.loads(F.read_text(encoding='utf8')); Q = d['questions']; by = {q['id']: q for q in Q}; rnd = random.Random(7)
def opts(a, w):
    l = [a] + w; assert len(set(x.lower() for x in l)) == len(l) and len(l) > 2, l
    rnd.shuffle(l); return [{'l': 'ABCD'[i], 't': t} for i, t in enumerate(l)], 'ABCD'[l.index(a)]
new, cur, seen = {}, None, set()
for ln in T.strip().splitlines():
    ln = ln.strip()
    if not ln: continue
    if ln[0] == '@': cur = ln[1:]; assert cur in by and by[cur].get('w') and cur not in new, cur; new[cur] = []; continue
    p = [x.strip() for x in ln.split('|')]; assert len(p) in (3, 4) and p[0] not in seen, ln; seen.add(p[0]); new[cur].append(p)
left = [q['id'] for q in Q if q['lec'][:-1].endswith('-p') and q.get('w') and not q['lec'].startswith('phar') and q['id'] not in new]; assert not left, left
out = []
for q in Q:
    if q['id'] not in new: out.append(q); continue
    for i, p in enumerate(new[q['id']]):
        o, a = opts(p[1], [x.strip() for x in p[2].split(';')])
        n = {'id': q['id'] + ('' if not i else '-' + 'abcdef'[i]), 'lec': q['lec'], 'src': 'prac', 'q': p[0], 'o': o, 'a': a}
        if q.get('tag'): n['tag'] = q['tag']
        if len(p) == 4: n['pics'] = [q['pics'][int(p[3]) - 1]]
        if not i: n['ma'] = q['ma']; n.update({'x': q['x']} if q.get('x') else {})
        else: n['of'] = q['id']
        out.append(n)
s = (R / 'src/6e-osce.js').read_text(encoding='utf8'); s = s[s.index('const OH = ['):]; s = s[s.index('\n') + 1:s.index('\n];')]
oh = ast.literal_eval('[' + s + ']'); assert len(oh) == sum(OHL.values()), len(oh)
it = iter(oh); ph = [('phar-' + k, *next(it)) for k, n in OHL.items() for _ in range(n)] + PH
for k, (lec, q, a, w) in enumerate(ph):
    l = [a] + w; rnd.shuffle(l); out.append({'id': f'f2p-phm-{k + 1}', 'lec': lec, 'src': 'prac', 'q': q, 'o': [{'l': 'ABCD'[i], 't': t} for i, t in enumerate(l)], 'a': 'ABCD'[l.index(a)]})
d['questions'] = out; ids = [q['id'] for q in out]; assert len(ids) == len(set(ids))
F.write_text(json.dumps(d, ensure_ascii=False, indent=0), encoding='utf8')
# near repeats of questions already in the bank
W = lambda q: set(re.findall(r'[a-z0-9]{3,}', q['q'].lower())) - set('the what which this that are and for with from does used use one following these of'.split())
A = lambda q: ' '.join(o['t'].lower() for o in q['o'] if o['l'] in q['a'])
P = [q for q in out if q['lec'][-2] == 'p' and not q.get('w')]; E = [q for q in out if not q.get('w')]
for q in P:
    for e in E:
        if e['id'] >= q['id'] and e in P or e is q: continue
        x, y = W(q), W(e); j = len(x & y) / max(1, min(len(x), len(y))); same = A(q)[:12] == A(e)[:12]
        if same and j > .5 or j > .85: print(f"{j:.2f} {q['id']} {q['q']} => {A(q)}\n     {e['id']} {e['q'][:130]} => {A(e)}")
print(len(out), len(P))
