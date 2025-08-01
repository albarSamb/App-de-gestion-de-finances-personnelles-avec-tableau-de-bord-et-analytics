import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';

export const validateRequest = (schema: z.ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          error: 'Données invalides',
          details: error.issues.map((err: z.ZodIssue) => ({
            field: err.path.join('.'),
            message: err.message
          }))
        });
        return;
      }
      res.status(500).json({ error: 'Erreur de validation' });
      return;
    }
  };
};

// Schémas de validation
export const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Email invalide'),
    password: z.string().min(8, 'Le mot de passe doit faire au moins 8 caractères'),
    firstName: z.string().min(1, 'Le prénom est requis'),
    lastName: z.string().min(1, 'Le nom est requis')
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Email invalide'),
    password: z.string().min(1, 'Le mot de passe est requis')
  })
});

export const transactionSchema = z.object({
  body: z.object({
    amount: z.number().positive('Le montant doit être positif'),
    description: z.string().optional(),
    categoryId: z.string().uuid().optional(),
    transactionDate: z.string().refine((date) => !isNaN(Date.parse(date)), 'Date invalide'),
    type: z.enum(['income', 'expense'])
  })
});

export const categorySchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Le nom est requis'),
    color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Couleur hexadécimale invalide'),
    icon: z.string().optional()
  })
});