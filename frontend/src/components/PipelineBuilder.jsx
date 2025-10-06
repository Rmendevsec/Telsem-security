// PipelineBuilder.jsx
import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import {
  Paper,
  Typography,
  Button,
  Card,
  CardContent,
  IconButton,
  Chip
} from '@mui/material';
import { Add, Delete, DragIndicator } from '@mui/icons-material';

const PipelineBuilder = () => {
  const [steps, setSteps] = useState([]);
  const [availableTools] = useState([
    { id: 'nmap', name: 'Nmap Scan', description: 'Network discovery and security auditing' },
    { id: 'naabu', name: 'Naabu Scan', description: 'Fast port scanner' },
    { id: 'sqlmap', name: 'SQL Injection', description: 'Automatic SQL injection detection' },
    { id: 'amass', name: 'Amass', description: 'Network mapping and attack surface detection' }
  ]);

  const addStep = (tool) => {
    const newStep = {
      id: `step-${Date.now()}`,
      tool: tool.id,
      name: tool.name,
      options: {}
    };
    setSteps([...steps, newStep]);
  };

  const removeStep = (stepId) => {
    setSteps(steps.filter(step => step.id !== stepId));
  };

  const onDragEnd = (result) => {
    if (!result.destination) return;
    
    const items = Array.from(steps);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    
    setSteps(items);
  };

  return (
    <Paper elevation={2} sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        Pipeline Builder
      </Typography>
      
      <div style={{ display: 'flex', gap: '20px' }}>
        {/* Available Tools */}
        <div style={{ flex: 1 }}>
          <Typography variant="h6" gutterBottom>
            Available Tools
          </Typography>
          {availableTools.map(tool => (
            <Card key={tool.id} sx={{ mb: 1 }}>
              <CardContent>
                <Typography variant="subtitle1">{tool.name}</Typography>
                <Typography variant="body2" color="textSecondary">
                  {tool.description}
                </Typography>
                <Button
                  size="small"
                  onClick={() => addStep(tool)}
                  startIcon={<Add />}
                >
                  Add to Pipeline
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
        
        {/* Pipeline Steps */}
        <div style={{ flex: 2 }}>
          <Typography variant="h6" gutterBottom>
            Pipeline Steps ({steps.length})
          </Typography>
          
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="pipeline-steps">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef}>
                  {steps.map((step, index) => (
                    <Draggable key={step.id} draggableId={step.id} index={index}>
                      {(provided) => (
                        <Card
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          sx={{ mb: 1, p: 2 }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <div {...provided.dragHandleProps}>
                              <DragIndicator />
                            </div>
                            <div style={{ flex: 1 }}>
                              <Typography variant="subtitle1">
                                {step.name}
                              </Typography>
                              <Chip label={step.tool} size="small" />
                            </div>
                            <IconButton onClick={() => removeStep(step.id)}>
                              <Delete />
                            </IconButton>
                          </div>
                        </Card>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
          
          {steps.length > 0 && (
            <Button
              variant="contained"
              color="primary"
              fullWidth
              sx={{ mt: 2 }}
              onClick={() => {/* Save pipeline */}}
            >
              Save Pipeline
            </Button>
          )}
        </div>
      </div>
    </Paper>
  );
};

export default PipelineBuilder;