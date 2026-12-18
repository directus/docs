export default function linguistToShiki(linguistLang: string): string {
	switch (linguistLang) {
		case 'JavaScript': return 'js';
		case 'GraphQL': return 'graphql';
		default: return linguistLang.toLowerCase();
	}
}
