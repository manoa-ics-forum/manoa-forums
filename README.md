![ci-badge](https://github.com/manoa-ics-forum/manoa-forums/workflows/ci/badge.svg)

For details, please see http://ics-software-engineering.github.io/nextjs-application-template/.

## Installation

1. **Create a postgres database**
```
createdb forums-db
```
2. **Clone the Repo**

```
git clone https://github.com/manoa-ics-forum/manoa-forums.git
cd manoa-forums
```

3. **Create .env file**

    * Copy the sample.env file and rename it to ```.env```.
    * Change the ```DATABASE_URL``` to match your postgresql setup.

4. **Install Dependencies**
```
npm install
```

5. **Run Database Migrations**
```
npx prisma migrate dev
```

6. **Generate Prisma client**
```
npx prisma generate
```

7. **Seed The Database**
```
npm run seed
```

8. **Start Development Server**
```
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

