# Ozone Defender - iPhone

A phone-friendly retro arcade-style Canvas game that teaches how chlorofluorocarbons (CFCs) damage ozone in the stratosphere.

Students play in the browser, shoot CFCs before UV radiation breaks them apart, and see how released chlorine atoms persist while destroying multiple ozone molecules.

## Files

- `index.html` - Page structure and Canvas element
- `styles.css` - Retro arcade styling
- `game.js` - Game logic, drawing, controls, and educational messages

## 1. Local Run

1. Put `index.html`, `styles.css`, `game.js`, and `README.md` in the same folder.
2. Double-click `index.html`.
3. The game opens in your default browser.

You can also right-click `index.html` and choose **Open With** followed by your preferred browser.

## 2. GitHub Pages Deployment

1. Go to [GitHub](https://github.com/) and sign in.
2. Click **New repository**.
3. Give the repository a name, such as `ozone-defender-iphone`.
4. Choose **Public** if you want students to access it without signing in.
5. Click **Create repository**.
6. Click **uploading an existing file**.
7. Upload these files:
   - `index.html`
   - `styles.css`
   - `game.js`
   - `README.md`
8. Click **Commit changes**.
9. Open the repository **Settings** tab.
10. In the left sidebar, click **Pages**.
11. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
12. Set **Branch** to `main` and folder to `/root`.
13. Click **Save**.
14. Wait about 1-3 minutes.
15. GitHub Pages will show a public URL, usually like:

```text
https://YOUR-USERNAME.github.io/ozone-defender-iphone/
```

Share that link with students. They should be able to click it and play instantly in a browser.

## 3. Netlify Deployment

1. Go to [Netlify](https://www.netlify.com/) and sign in.
2. Open **Sites**.
3. Choose **Add new site**.
4. Select **Deploy manually** or the drag-and-drop deploy option.
5. Drag the folder containing `index.html`, `styles.css`, `game.js`, and `README.md` into Netlify.
6. Netlify will upload the files and create a public site.
7. Copy the Netlify URL, usually like:

```text
https://random-name.netlify.app/
```

You can share that URL with students immediately. Netlify also lets you rename the site in **Site settings**.

## 4. Optional: OpenAI Sharing Method

If your ChatGPT account has Canvas or a similar code-sharing feature:

1. Open a new ChatGPT conversation.
2. Ask ChatGPT to create an HTML, CSS, and JavaScript Canvas project.
3. Paste the contents of:
   - `index.html`
   - `styles.css`
   - `game.js`
4. Ask ChatGPT to place the files into Canvas.
5. Use the available share option to create a link.

This method is optional and is not guaranteed to work for all users, schools, browsers, or devices. For classroom use, GitHub Pages or Netlify is more reliable.

## 5. Final Result

Students should be able to click one public link and instantly play the game in a browser. No install, login, API, framework, or build step is required.

## Teaching Notes

The game represents these ideas:

- CFCs rise upward from Earth because they are stable.
- UV radiation enters from the top of the stratosphere.
- When UV hits a CFC, chlorine atoms are released.
- Chlorine destroys ozone molecules labeled `O₃`.
- Chlorine remains after a collision, showing the catalytic cycle.
- As ozone health drops, the game warns that more harmful UV can reach Earth.

To adjust difficulty, open `game.js` and edit the `CONFIG` object near the top.
