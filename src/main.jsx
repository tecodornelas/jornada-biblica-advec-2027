
import React, { Component, useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom/client';
import {
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Home,
  Menu,
  BookMarked,
  ArrowRight,
  Clock3,
  CheckCircle2,
  Printer,
  Search,
  BookText
} from 'lucide-react';
import logo from '../LOGO - ADVEC.png';
import './style.css';
import { supabase } from './supabase';

const TOTAL_CAPITULOS_BIBLIA = 1189;

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril',
  'Maio', 'Junho', 'Julho', 'Agosto',
  'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const PERFIS_ADMIN = ['pastor', 'vice_dirigente', 'secretario'];

function normalizarTexto(valor = '') {
  return String(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizarNomeLivro(nome = '') {
  let livro = normalizarTexto(nome)
    .replace(/[.,]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  livro = livro.replace(/^III\s+/, '3 ');
  livro = livro.replace(/^II\s+/, '2 ');
  livro = livro.replace(/^I\s+/, '1 ');

  if (livro === 'CANTARES') livro = 'CANTICOS';
  if (livro === '1 TESSALON') livro = '1 TESSALONICENSES';
  if (livro === '2 TESSALON') livro = '2 TESSALONICENSES';

  return livro;
}

function chaveCapitulo(livro, capitulo) {
  return `${normalizarNomeLivro(livro)}|${Number(capitulo)}`;
}

function localizarLivro(nome, catalogo) {
  const procurado = normalizarNomeLivro(nome);
