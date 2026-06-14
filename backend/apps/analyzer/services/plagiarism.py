import re
import math
import numpy as np

STOP_WORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "aren't", 
    "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but", "by", 
    "can't", "cannot", "could", "couldn't", "did", "didn't", "do", "does", "doesn't", "doing", "don't", 
    "down", "during", "each", "few", "for", "from", "further", "had", "hadn't", "has", "hasn't", "have", 
    "haven't", "having", "he", "he'd", "he'll", "he's", "her", "here", "here's", "hers", "herself", 
    "him", "himself", "his", "how", "how's", "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is", 
    "isn't", "it", "it's", "its", "itself", "let's", "me", "more", "most", "mustn't", "my", "myself", 
    "no", "nor", "not", "of", "off", "on", "once", "only", "or", "other", "ought", "our", "ours", 
    "ourselves", "out", "over", "own", "same", "shan't", "she", "she'd", "she'll", "she's", "should", 
    "shouldn't", "so", "some", "such", "than", "that", "that's", "the", "their", "theirs", "them", 
    "themselves", "then", "there", "there's", "these", "they", "they'd", "they'll", "they're", 
    "they've", "this", "those", "through", "to", "too", "under", "until", "up", "very", "was", 
    "wasn't", "we", "we'd", "we'll", "we're", "we've", "were", "weren't", "what", "what's", "when", 
    "when's", "where", "where's", "which", "while", "who", "who's", "whom", "why", "why's", "with", 
    "won't", "would", "wouldn't", "you", "you'd", "you'll", "you're", "you've", "your", "yours", 
    "yourself", "yourselves"
}

class PlagiarismAnalyzer:
    @staticmethod
    def clean_and_tokenize(text):
        if not text:
            return []
        text = text.lower()
        # Alphanumeric words extraction
        words = re.findall(r'\b[a-z0-9]+\b', text)
        return [w for w in words if w not in STOP_WORDS and len(w) > 1]

    @staticmethod
    def get_sentences(text):
        # Splits sentences by standard marks (. ! ?)
        sentences = re.split(r'(?<=[.!?])\s+', text)
        return [s.strip() for s in sentences if s.strip()]

    @classmethod
    def calculate_cosine_similarity(cls, doc1_text, doc2_text):
        tokens1 = cls.clean_and_tokenize(doc1_text)
        tokens2 = cls.clean_and_tokenize(doc2_text)
        
        if not tokens1 or not tokens2:
            return 0.0
            
        # Build combined vocabulary
        vocab = list(set(tokens1 + tokens2))
        vocab_index = {word: i for i, word in enumerate(vocab)}
        
        # Word counts
        counts1 = {}
        for t in tokens1:
            counts1[t] = counts1.get(t, 0) + 1
            
        counts2 = {}
        for t in tokens2:
            counts2[t] = counts2.get(t, 0) + 1

        # TF vectors
        vec1 = np.zeros(len(vocab))
        vec2 = np.zeros(len(vocab))
        
        for w, count in counts1.items():
            vec1[vocab_index[w]] = count / len(tokens1)
            
        for w, count in counts2.items():
            vec2[vocab_index[w]] = count / len(tokens2)
            
        # Calculate IDF locally for these 2 documents
        for w in vocab:
            df = 0
            if w in counts1: df += 1
            if w in counts2: df += 1
            
            # Simple TF-IDF IDF formula
            idf = math.log((1 + 2) / (1 + df)) + 1
            idx = vocab_index[w]
            vec1[idx] *= idf
            vec2[idx] *= idf

        # Cosine calculation using NumPy
        dot_product = np.dot(vec1, vec2)
        norm1 = np.linalg.norm(vec1)
        norm2 = np.linalg.norm(vec2)
        
        if norm1 == 0 or norm2 == 0:
            return 0.0
            
        similarity = dot_product / (norm1 * norm2)
        return float(similarity)

    @classmethod
    def analyze(cls, uploaded_text, corpus_documents):
        """
        Compare uploaded document text against all documents in database corpus.
        """
        uploaded_sentences = cls.get_sentences(uploaded_text)
        overall_max_similarity = 0.0
        sentence_matches = set()
        matched_sources_details = []

        for doc in corpus_documents:
            doc_id = doc.get('id')
            doc_title = doc.get('title')
            doc_content = doc.get('content')
            
            # Calculate overall similarity score
            sim = cls.calculate_cosine_similarity(uploaded_text, doc_content)
            if sim > overall_max_similarity:
                overall_max_similarity = sim
                
            # If doc has reasonable general similarity, check sentence by sentence
            if sim > 0.02:
                doc_sentences = cls.get_sentences(doc_content)
                matched_snippets = []
                
                for u_idx, u_sent in enumerate(uploaded_sentences):
                    # Skip extremely short sentences
                    if len(u_sent.split()) < 4:
                        continue
                    
                    for d_sent in doc_sentences:
                        if len(d_sent.split()) < 4:
                            continue
                        
                        sent_sim = cls.calculate_cosine_similarity(u_sent, d_sent)
                        if sent_sim > 0.55: # Sentence similarity threshold
                            matched_snippets.append({
                                'user_sentence': u_sent,
                                'source_sentence': d_sent,
                                'similarity': round(sent_sim * 100, 2)
                            })
                            sentence_matches.add(u_idx)
                            break
                
                if matched_snippets or sim > 0.05:
                    if sim > 0.5:
                        status = "High Match"
                    elif sim > 0.15:
                        status = "Moderate Match"
                    else:
                        status = "Low Match"
                        
                    # Extract matched content snippet
                    snippet = matched_snippets[0]['user_sentence'] if matched_snippets else "General contextual overlap"
                    if len(snippet) > 120:
                        snippet = snippet[:117] + "..."
                        
                    matched_sources_details.append({
                        'source_id': doc_id,
                        'source_name': doc_title,
                        'similarity_percentage': round(sim * 100, 2),
                        'matched_content': snippet,
                        'status': status,
                    })

        # Calculate plagiarism percentage
        if len(uploaded_sentences) > 0:
            sentence_plag_percentage = (len(sentence_matches) / len(uploaded_sentences)) * 100
        else:
            sentence_plag_percentage = 0.0
            
        # Aggregate plagiarism percentage
        plagiarism_percentage = max(overall_max_similarity * 100, sentence_plag_percentage)
        plagiarism_percentage = min(100.0, plagiarism_percentage)
        
        # Content metrics
        words = uploaded_text.split()
        word_count = len(words)
        sentence_count = len(uploaded_sentences)
        page_count = max(1, math.ceil(word_count / 250))
        
        sentence_analysis = []
        for idx, sent in enumerate(uploaded_sentences):
            sentence_analysis.append({
                'text': sent,
                'is_plagiarized': idx in sentence_matches,
                'is_ai': False # Populated by AI module
            })

        return {
            'plagiarism_percentage': round(plagiarism_percentage, 1),
            'similarity_score': round(overall_max_similarity, 4),
            'word_count': word_count,
            'sentence_count': sentence_count,
            'page_count': page_count,
            'matched_sources': sorted(matched_sources_details, key=lambda x: x['similarity_percentage'], reverse=True),
            'sentence_analysis': sentence_analysis
        }
