title: What a token is
short: Token
date: 2026-12-25
lead: A piece of text the model reads and writes with. Prices are counted in tokens.

A model does not see letters or words. Its text is cut into pieces: a short word is usually one token, a long one splits into several. Other languages often take more tokens than English, because most training text was in English.

This explains some odd mistakes. A model can stumble over how many times the letter “r” appears in a word, because it does not see letters.

You also pay by the token, separately for what you send and what you get back. The [price table](/models/) shows what that comes to.
