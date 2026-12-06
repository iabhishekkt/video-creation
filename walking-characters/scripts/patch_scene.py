with open(r'e:\Reels\walking-characters\src\WalkingCharactersScene.tsx', 'r', encoding='utf-8') as f:
    c = f.read()

# 1. Add import
if 'RobloxCharacter' not in c:
    c = c.replace(
        "import { Character } from './components/characters/Character';",
        "import { Character } from './components/characters/Character';\nimport { RobloxCharacter } from './components/characters/RobloxCharacter';"
    )

# 2. Add useRoblox prop
if 'useRoblox?: boolean;' not in c:
    c = c.replace(
        "  environment?: EnvironmentType;",
        "  environment?: EnvironmentType;\n  useRoblox?: boolean;"
    )

if 'useRoblox = false' not in c:
    c = c.replace(
        "  environment = 'jungle'",
        "  environment = 'jungle',\n  useRoblox = false"
    )

# 3. Use RobloxCharacter when useRoblox is true
old_chars = """    const character1 = new Character(character1Style);
    character1.position.set(-0.8, characterYPosition, 0);
    const character1Animations = new CharacterAnimations(character1, 0);
    character1Ref.current = { character: character1, animations: character1Animations };
    sceneSetup.scene.add(character1);
    
    const character2 = new Character(character2Style);"""

new_chars = """    const character1 = useRoblox ? (new RobloxCharacter(character1Style) as any) : new Character(character1Style);
    character1.position.set(-0.8, characterYPosition, 0);
    const character1Animations = new CharacterAnimations(character1, 0);
    character1Ref.current = { character: character1, animations: character1Animations };
    sceneSetup.scene.add(character1);
    
    const character2 = useRoblox ? (new RobloxCharacter(character2Style) as any) : new Character(character2Style);"""

# Normalize \r\n to \n for replacement
c_unix = c.replace('\r\n', '\n')
old_unix = old_chars.replace('\r\n', '\n')
new_unix = new_chars.replace('\r\n', '\n')

if old_unix in c_unix:
    c_unix = c_unix.replace(old_unix, new_unix)
    with open(r'e:\Reels\walking-characters\src\WalkingCharactersScene.tsx', 'w', encoding='utf-8') as f:
        f.write(c_unix)
    print("SUCCESS: WalkingCharactersScene.tsx patched with RobloxCharacter support!")
else:
    print("WARNING: character replacement block not found in WalkingCharactersScene.tsx")
