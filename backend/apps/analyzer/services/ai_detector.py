import re
import numpy as np

# Words and phrases overrepresented in typical LLM/ChatGPT generated essays
AI_SIGNATURE_WORDS = {
    "delve", "testament", "tapestry", "moreover", "furthermore", "consequently", 
    "subsequently", "notably", "meticulously", "pivotal", "demystify", "beacon", 
    "in conclusion", "it is crucial", "crucial role", "essential to note", 
    "plays a vital", "remains a testament", "multifaceted", "underscores", 
    "invaluable", "seamlessly", "realm", "not only", "elevate", "foster",
    "transformative", "exponentially", "paradigm shift", "as a result", "deeply"
}

class AIDetector:
    @staticmethod
    def split_sentences(text):
        if not text:
            return []
        sentences = re.split(r'(?<=[.!?])\s+', text)
        return [s.strip() for s in sentences if s.strip()]

    @classmethod
    def analyze(cls, text):
        """
        Analyze statistical properties of text to predict if it is AI generated.
        Returns:
            ai_percentage: float (0 - 100)
            human_percentage: float (0 - 100)
            confidence_score: float (0.0 - 1.0)
            ai_sentences: list of booleans (whether each sentence is likely AI generated)
        """
        if not text or len(text.strip()) == 0:
            return {
                'ai_percentage': 0.0,
                'human_percentage': 100.0,
                'confidence_score': 1.0,
                'ai_sentences': []
            }

        sentences = cls.split_sentences(text)
        total_sentences = len(sentences)
        
        words = text.lower().split()
        total_words = len(words)
        
        if total_words < 12:
            return {
                'ai_percentage': 0.0,
                'human_percentage': 100.0,
                'confidence_score': 0.2,
                'ai_sentences': [False] * total_sentences
            }

        # 1. Burstiness (Sentence Length Variance)
        sent_lengths = [len(s.split()) for s in sentences]
        avg_len = np.mean(sent_lengths)
        std_len = np.std(sent_lengths)
        
        # Lower std_len = lower burstiness (monotonous, uniform length - typical of AI)
        # Human writing standard deviation is usually > 8. AI is usually 2 to 4.
        burstiness_ai_score = max(0.0, min(100.0, (9.0 - std_len) * 12.0))

        # 2. Lexical Diversity (Type-Token Ratio)
        unique_words = len(set(words))
        ttr = unique_words / total_words
        # Adjust TTR for document length (TTR decreases naturally as length grows)
        expected_ttr = 10.0 / (total_words ** 0.35)
        ttr_ratio = ttr / expected_ttr
        
        # Lower lexical diversity = higher AI score
        lexical_ai_score = max(0.0, min(100.0, (1.05 - ttr_ratio) * 180.0))

        # 3. AI Signature Words Density
        ai_word_count = 0
        cleaned_text = re.sub(r'[^\w\s]', '', text.lower())
        
        for signature in AI_SIGNATURE_WORDS:
            # Regex match whole words or exact phrases
            pattern = rf'\b{re.escape(signature)}\b'
            matches = re.findall(pattern, cleaned_text)
            ai_word_count += len(matches)

        density = (ai_word_count / total_words) * 100
        # Over 1.5% signature density is highly predictive of AI
        signature_ai_score = min(100.0, density * 65.0)

        # 4. Overall Weighted Score
        # Weights: Signature Word Density (45%), Burstiness (35%), Lexical Diversity (20%)
        ai_percentage = (signature_ai_score * 0.45) + (burstiness_ai_score * 0.35) + (lexical_ai_score * 0.20)
        
        # Post-processing adjustments for typical edge cases
        if total_words > 150:
            if density > 1.3:
                ai_percentage = max(ai_percentage, 82.0)
            elif density < 0.15 and std_len > 8.5:
                ai_percentage = min(ai_percentage, 10.0)
        
        ai_percentage = max(0.0, min(100.0, ai_percentage))
        human_percentage = 100.0 - ai_percentage
        
        # Confidence score increases with length of analysis
        confidence_score = min(0.99, 0.4 + (total_words / 1500.0))

        # Classify sentence by sentence
        ai_sentences = []
        for sent in sentences:
            sent_words = re.sub(r'[^\w\s]', '', sent.lower()).split()
            sent_len = len(sent_words)
            if sent_len < 4:
                ai_sentences.append(False)
                continue
                
            has_signature = any(word in sent_words for word in AI_SIGNATURE_WORDS)
            # AI sentences are usually monotonous (close to average length)
            is_monotonous = abs(sent_len - avg_len) < 3.5
            
            score = 0.0
            if has_signature: score += 0.5
            if is_monotonous: score += 0.3
            if std_len < 4.5: score += 0.2
            
            ai_sentences.append(score >= 0.5)

        return {
            'ai_percentage': round(ai_percentage, 1),
            'human_percentage': round(human_percentage, 1),
            'confidence_score': round(confidence_score, 2),
            'ai_sentences': ai_sentences
        }
