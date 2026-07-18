# Deploying QuizGen AI to AWS

Two supported paths. **App Runner is the simplest** (recommended for this
assignment) — it builds/runs your container and gives you a public HTTPS URL
automatically. Elastic Beanstalk is included as an alternative since it's
explicitly allowed too.

Either way, the only secret you configure in AWS is `GEMINI_API_KEY`.

---

## Option A — AWS App Runner (recommended)

### A1. Push the image to Amazon ECR

```bash
# 1. Set your details
export AWS_REGION=ap-south-1          # pick your region
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export REPO_NAME=quizgen-ai

# 2. Create the ECR repository (one-time)
aws ecr create-repository --repository-name $REPO_NAME --region $AWS_REGION

# 3. Authenticate Docker to ECR
aws ecr get-login-password --region $AWS_REGION \
  | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

# 4. Build for the linux/amd64 platform App Runner expects
docker build --platform linux/amd64 -t $REPO_NAME .

# 5. Tag and push
docker tag $REPO_NAME:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$REPO_NAME:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$REPO_NAME:latest
```

### A2. Create the App Runner service

**Console path** (fastest for a first deploy):

1. Open **AWS Console → App Runner → Create service**.
2. Source: **Container registry** → **Amazon ECR** → browse to the image you
   just pushed (`quizgen-ai:latest`). Choose **manual** deployment trigger (or
   automatic, so future `docker push`es auto-redeploy).
3. If prompted, create/select an **ECR access role** (App Runner does this
   for you with one click).
4. **Service settings**:
   - Port: `8080`
   - Environment variables:
     - `GEMINI_API_KEY` = *(paste your Gemini key)*
     - `GEMINI_MODEL` = `gemini-2.5-flash` (optional)
   - CPU/Memory: `1 vCPU / 2 GB` is plenty for a demo.
5. Health check: path `/api/health`, protocol HTTP — already implemented in
   the app.
6. Click **Create & deploy**. In a few minutes App Runner gives you a public
   URL like:
   `https://xxxxxxx.ap-south-1.awsapprunner.com`

That URL is already **HTTPS** — nothing else to configure.

### A3. Updating later

Push a new image tag to the same ECR repo (or the same `:latest` tag with
automatic deployments enabled) and App Runner redeploys with zero downtime.

---

## Option B — AWS Elastic Beanstalk (Docker platform)

1. Install the EB CLI: `pip install awsebcli`
2. From the project root (where the `Dockerfile` lives):
   ```bash
   eb init -p docker quizgen-ai --region ap-south-1
   eb create quizgen-ai-env
   ```
3. Set your secret without ever putting it in code or `eb` config files:
   ```bash
   eb setenv GEMINI_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx GEMINI_MODEL=gemini-2.5-flash
   ```
4. Deploy: `eb deploy`
5. Open the app: `eb open` — Beanstalk gives you a URL like
   `http://quizgen-ai-env.eba-xxxxx.ap-south-1.elasticbeanstalk.com`.
6. **For HTTPS**: add a Beanstalk **load balancer listener on 443** with an
   AWS Certificate Manager (ACM) cert, or put **CloudFront** in front of the
   Beanstalk URL (also gives you a CDN + custom domain for free). This step
   is what App Runner gives you automatically, which is why Option A is
   recommended if you want the least setup.

---

## Environment variables checklist (either option)

| Key | Where to set it | Notes |
|---|---|---|
| `GEMINI_API_KEY` | App Runner "Environment variables" / `eb setenv` | **Never** commit this. Rotate it if it's ever exposed. |
| `GEMINI_MODEL` | same | optional, defaults to `gemini-2.5-flash` |
| `PORT` | usually auto-set by AWS | app also defaults to `8080` if unset |
| `CLIENT_ORIGIN` | same | leave as `*` for the single-container setup |

---

## Verifying the live deployment

1. Visit the public URL — you should see the QuizGen AI setup screen.
2. Generate a small quiz (e.g. 3 objective questions on "General Knowledge").
3. Answer and submit — confirm the AI tutor explanations stream in
   progressively rather than appearing all at once.
4. Hit `<your-url>/api/health` — should return `{"status":"ok", ...}`.

Paste this public URL into your **Concept Note** and **Project Report**
(`docs/concept_note.md`, `docs/project_report_template.md`).

---

## Cost & scaling notes

- App Runner bills per vCPU/memory-second while your service is running.
  The Gemini API itself is free within Google AI Studio's free-tier limits
  (requests-per-minute and daily token caps) — plenty for building and
  demoing this project. Only move to a paid Gemini plan if you expect
  heavy, sustained traffic.
- Scale-to-zero is not available on App Runner; if you want to minimize idle
  cost for a short-lived class project, delete/pause the service after
  submission and redeploy from the same ECR image when needed.
- The in-memory quiz store (`server/services/store.js`) is fine for a single
  instance/demo. If you scale to multiple instances, replace it with
  DynamoDB or ElastiCache/Redis so all instances share quiz state.
