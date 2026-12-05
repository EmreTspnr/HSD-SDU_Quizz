from datetime import datetime

from pydantic import Field, model_validator

from app.schemas.base import CamelModel



class OptionIn(CamelModel):
    id: str | None = None
    text: str = Field(min_length=1, max_length=200)


class QuestionIn(CamelModel):
    id: str | None = None
    text: str = Field(min_length=1, max_length=500)
    duration_sec: int = Field(default=20, ge=5, le=120)
    points: int = Field(default=1000, ge=0, le=10000)
    options: list[OptionIn] = Field(min_length=2, max_length=6)
    correct_option_id: str

    @model_validator(mode="after")
    def check_options(self):
       
        for index, option in enumerate(self.options):
            if option.id is None:
                option.id = chr(ord("A") + index)

        option_ids = [option.id for option in self.options]
        if len(set(option_ids)) != len(option_ids):
            raise ValueError("Option ids must be unique within a question")
        if self.correct_option_id not in option_ids:
            raise ValueError("correctOptionId must match one of the options")
        return self


class QuizIn(CamelModel):
    title: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=300)
    questions: list[QuestionIn] = Field(min_length=1, max_length=50)

    @model_validator(mode="after")
    def assign_question_ids(self):
      
        for index, question in enumerate(self.questions, start=1):
            if question.id is None:
                question.id = f"q_{index:02d}"

        question_ids = [question.id for question in self.questions]
        if len(set(question_ids)) != len(question_ids):
            raise ValueError("Question ids must be unique within a quiz")
        return self



class OptionOut(CamelModel):
    id: str
    text: str


class QuestionOut(CamelModel):
    id: str
    text: str
    duration_sec: int
    points: int
    options: list[OptionOut]
    correct_option_id: str


class QuizOut(CamelModel):
    id: str
    title: str
    description: str
    created_at: datetime
    questions: list[QuestionOut]


class QuizSummary(CamelModel):
    id: str
    title: str
    description: str
    question_count: int