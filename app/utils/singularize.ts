const irregular: Record<string, string> = {
	people: 'person',
	children: 'child',
	men: 'man',
	women: 'woman',
	teeth: 'tooth',
	feet: 'foot',
	mice: 'mouse',
	geese: 'goose',
};

export default function singularize(word: string): string {
	if (!word) return word;
	const lower = word.toLowerCase();
	if (irregular[lower]) return irregular[lower];

	if (/(ies)$/i.test(word)) return word.replace(/ies$/i, 'y');
	if (/(xes|sses|shes|ches)$/i.test(word)) return word.replace(/es$/i, '');
	if (/([^aeiou])s$/i.test(word)) return word.replace(/s$/i, '');
	return word;
}
